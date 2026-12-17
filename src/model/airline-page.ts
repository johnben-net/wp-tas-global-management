// All values of one airline, for its page.
import { type AirlineItem, describeAirline, profileOf } from './airline-item.ts';
import type { TotalChange } from './changes.ts';
import { type GlobeData, pointsOf, routeLinesOf, targetOf } from './globe-data.ts';
import { type LevelMark, levelOf, type Mark, markOf, type Named, nameOf } from './names.ts';
import { divide } from './numbers.ts';
import { entries, find, type Register, rowsOn } from './register.ts';
import type { OpenRegister } from './results.ts';
import { fleetIn, fleetSizeIn, isInTitle, routesIn } from './submissions.ts';
import { dateOf } from './time.ts';
import type { Evaluation, Submission } from './types.ts';

export interface EvaluationItem {
  readonly id: string;
  readonly date: string;
  readonly letter: Mark | null;
  readonly fleetSize: number | null;
  readonly routes: number | null;
}

export interface AreaItem extends Named {
  readonly letter: Mark | null;
  readonly notes: readonly string[];
}

export interface HubItem extends Named {
  readonly movements: number;
  readonly share: number | null;
  readonly congestion: number | null;
  readonly level: LevelMark | null;
}

export interface AircraftItem extends Named {
  readonly number: number;
  /** Empty if there is no previous submission. */
  readonly change: number | null;
  /** The number, divided by the largest number in the fleet. */
  readonly quotient: number | null;
}

/** The page shows this answer as lines of text. The module `answers.ts` makes them. */
export interface AnswerItem extends Named {
  readonly type: string;
  readonly answer: unknown;
}

export interface AirlinePage {
  readonly airline: AirlineItem;
  /** The last date when the rating is CORRECT. */
  readonly lastDate: string | null;
  /** The date of a submission that has no evaluation. */
  readonly newSubmissionAt: string | null;
  readonly totals: {
    readonly fleetSize: TotalChange;
    readonly movements: TotalChange;
    readonly routes: TotalChange;
  };
  readonly flights: number | null;
  readonly flightsForEachAircraft: number | null;
  readonly flightsForEachRoute: number | null;
  readonly countryShare: number | null;
  readonly evaluations: readonly EvaluationItem[];
  readonly areas: readonly AreaItem[];
  readonly hubs: readonly HubItem[];
  readonly globe: GlobeData;
  readonly fleet: readonly AircraftItem[];
  readonly answers: readonly AnswerItem[];
}

function letterIn(register: Register, letterId: string): Mark | null {
  const letter = find(register, 'letters', letterId);
  return letter ? markOf(letter) : null;
}

function describeFleet(
  register: Register,
  submission: Submission | undefined,
  previous: Submission | undefined,
): AircraftItem[] {
  const numbersIn = (from: Submission | undefined) =>
    new Map(
      (from ? (fleetIn(register, from) ?? []) : []).map(({ aircraftId, number }) => [
        aircraftId,
        number,
      ]),
    );
  const [now, before] = [numbersIn(submission), numbersIn(previous)];
  const largest = Math.max(...now.values());
  return [...new Set([...now.keys(), ...before.keys()])]
    .map((id) => {
      const number = now.get(id) ?? 0;
      return {
        ...nameOf(register, 'aircraft', id),
        number,
        change: previous ? number - (before.get(id) ?? 0) : null,
        quotient: divide(number, largest),
      };
    })
    .sort((a, b) => b.number - a.number);
}

function describeAreas(register: Register, evaluation: Evaluation | undefined): AreaItem[] {
  return (evaluation?.areas ?? []).map(({ areaId, letterId, notes }) => ({
    ...nameOf(register, 'areas', areaId),
    letter: letterIn(register, letterId),
    notes,
  }));
}

/** The answers that no panel shows on this date. Thus, if a panel stops, its answers stay on the page. */
function describeAnswers(
  register: Register,
  submission: Submission | undefined,
  date: string,
): AnswerItem[] {
  const ofPanels = rowsOn(register, 'panels', date).flatMap(({ uses }) => uses);
  return entries(register, 'form').flatMap(({ value: { id, label, type, use } }) => {
    const answer = submission?.answers[id];
    if (answer === undefined || isInTitle(use) || ofPanels.includes(use)) return [];
    return [{ id, label, type, answer }];
  });
}

/** Gives no result if the airline is not in the register. */
export function describeAirlinePage(open: OpenRegister, id: string): AirlinePage | undefined {
  const { register, ratings, results } = open;
  const airline = results.airlines.get(id);
  if (airline === undefined) return undefined;
  const { rating, newProfile } = airline;
  const profile = profileOf(airline);
  const changes = profile?.changes;
  const submission = profile ? find(register, 'submissions', profile.submissionId) : undefined;
  const previous = changes
    ? find(register, 'submissions', changes.previousSubmissionId)
    : undefined;
  const evaluation = rating.evaluationId
    ? find(register, 'evaluations', rating.evaluationId)
    : undefined;
  const hubs = (profile?.hubs ?? []).map(({ airportId, movements, airportShare, airport }) => ({
    ...nameOf(register, 'airports', airportId),
    movements,
    share: airportShare,
    congestion: airport.congestion,
    level: levelOf(register, airport.congestion, results.date),
  }));
  const points = pointsOf(register, hubs);
  const lines = routeLinesOf(register, submission);
  const first = (after: number | null = null): TotalChange => ({
    before: null,
    after,
    quotient: null,
  });

  return {
    airline: describeAirline(open, airline),
    lastDate: rating.lastDate,
    newSubmissionAt: newProfile?.sentAt ?? null,
    totals: {
      fleetSize: changes?.fleetSize ?? first(profile?.fleetSize),
      movements: changes?.movements ?? first(profile?.movements),
      routes: changes?.routes ?? first(profile?.routes),
    },
    flights: profile?.flights ?? null,
    flightsForEachAircraft: profile?.flightsForEachAircraft ?? null,
    flightsForEachRoute: profile?.flightsForEachRoute ?? null,
    countryShare: profile?.countryShare ?? null,
    evaluations: (ratings.ofAirlines.get(id) ?? [])
      .map((item) => ({
        id: item.evaluation.id,
        date: dateOf(item.evaluation.acceptedAt),
        letter: markOf(item.letter),
        fleetSize: fleetSizeIn(register, item.submission),
        routes: routesIn(register, item.submission),
      }))
      .filter(({ date }) => date <= results.date)
      .reverse(),
    areas: describeAreas(register, evaluation),
    hubs,
    globe: {
      points,
      lines,
      target: targetOf(id, points, lines),
      importantIds: null,
      selectedId: null,
    },
    fleet: describeFleet(register, submission, previous),
    answers: describeAnswers(register, submission, results.date),
  };
}
