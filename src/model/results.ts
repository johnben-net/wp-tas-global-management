// All calculated values of the register. The dashboard and the tools use only these results.
import { type AirportConflict, findConflicts } from './airport-conflicts.ts';
import { examinePlayer, type PlayerResult } from './clipper.ts';
import {
  type AirportResult,
  type CountryResult,
  examineAirports,
  examineCountries,
  makeProfile,
  type Profile,
} from './market.ts';
import {
  conditionOn,
  findPlaces,
  type LetterSequence,
  type RatingCondition,
  type Ratings,
  ratingOn,
  readRatings,
  submissionWithoutEvaluation,
} from './ratings.ts';
import { entries, type Register } from './register.ts';
import { readCorrectRegister } from './register-checks.ts';
import { makeStaffList, type StaffItem } from './staff-list.ts';
import { applicableStatus } from './status.ts';
import type { Files, Problem, Submission } from './types.ts';

export interface AirlineResult {
  readonly id: string;
  readonly playerId: string;
  readonly statusId: string | null;
  readonly rating: {
    readonly condition: RatingCondition;
    readonly evaluationId: string | null;
    readonly letterId: string | null;
    readonly place: number | null;
    readonly lastDate: string | null;
  };
  /** The values from the applicable submission. */
  readonly profile: Profile | null;
  /** The values from the last submission, if it has no evaluation. */
  readonly newProfile: Profile | null;
}

export interface Results {
  readonly date: string;
  readonly airlines: ReadonlyMap<string, AirlineResult>;
  readonly airports: ReadonlyMap<string, AirportResult>;
  readonly conflicts: readonly AirportConflict[];
  readonly countries: ReadonlyMap<string, CountryResult>;
  readonly players: ReadonlyMap<string, PlayerResult>;
  readonly letters: readonly LetterSequence[];
  readonly staffList: readonly StaffItem[];
  /** The data report. */
  readonly problems: readonly Problem[];
}

/** The register on one date. The pages get their values from it. */
export interface OpenRegister {
  readonly register: Register;
  readonly ratings: Ratings;
  readonly results: Results;
}

/** Calculates all values for a date, for example "2026-12-15". */
export function openRegister(files: Files, date: string): OpenRegister {
  const { register, problems } = readCorrectRegister(files);
  const ratings = readRatings(register);
  return { register, ratings, results: calculateFrom(register, ratings, problems, date) };
}

export function calculate(files: Files, date: string): Results {
  return openRegister(files, date).results;
}

function calculateFrom(
  register: Register,
  ratings: Ratings,
  problems: readonly Problem[],
  date: string,
): Results {
  const places = findPlaces(register, ratings, date);
  const airports = examineAirports(register, ratings, date);
  const conflicts = findConflicts(register, ratings, date);

  const airlines = entries(register, 'airlines').map(({ value }): [string, AirlineResult] => {
    const { id, playerId } = value;
    const status = applicableStatus(register, value, date);
    const rating = ratingOn(ratings, id, date);
    const sequence = places.letters.flatMap((letter) => letter.airlines);
    const profileOf = (submission: Submission | undefined) =>
      submission
        ? makeProfile(register, airports, submission, {
            isInShares: status?.isInShares === true,
            date,
          })
        : null;
    const result = {
      id,
      playerId,
      statusId: status?.id ?? null,
      rating: {
        condition: conditionOn(rating, date),
        evaluationId: rating?.evaluation.id ?? null,
        letterId: rating?.letter.id ?? null,
        place: sequence.find(({ airlineId }) => airlineId === id)?.place ?? null,
        lastDate: rating?.lastDate ?? null,
      },
      profile: profileOf(rating?.submission),
      newProfile: profileOf(submissionWithoutEvaluation(ratings, id, date)),
    };
    return [id, result];
  });
  const players = entries(register, 'players').map(({ value }): [string, PlayerResult] => [
    value.id,
    examinePlayer(register, ratings, value, date),
  ]);
  return {
    date,
    airlines: new Map(airlines),
    airports,
    conflicts,
    countries: examineCountries(register, ratings, date),
    players: new Map(players),
    letters: places.letters,
    staffList: makeStaffList(register, ratings, conflicts, date),
    problems: [...problems, ...places.problems],
  };
}
