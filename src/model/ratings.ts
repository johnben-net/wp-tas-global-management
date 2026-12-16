// The rating of each airline: its letter, its condition, and its place.
import { letterOfAirline } from './airline-letter.ts';
import { entries, find, type Register } from './register.ts';
import { applicableStatus, timeAwayOf } from './status.ts';
import { dateOf, lastDateOf } from './time.ts';
import type { Evaluation, LetterRow, Problem, Submission } from './types.ts';

export interface Rating {
  readonly path: string;
  readonly evaluation: Evaluation;
  readonly submission: Submission;
  readonly letter: LetterRow;
  /** The last date when the rating is CORRECT. */
  readonly lastDate: string;
}

export interface Ratings {
  readonly inSequence: readonly Rating[];
  readonly ofAirlines: ReadonlyMap<string, readonly Rating[]>;
  /** All submissions of each airline, in the sequence of their times. */
  readonly submissions: ReadonlyMap<string, readonly Submission[]>;
}

export type RatingCondition = 'unrated' | 'outOfDate' | 'correct';

/** Reads the ratings in the sequence of their times. If the times are the same, the identifier applies. */
export function readRatings(register: Register): Ratings {
  const months = find(register, 'limits', 'ratingMonths')?.value;
  const key = ({ acceptedAt, id }: Evaluation) => `${acceptedAt} ${id}`;
  const inSequence = entries(register, 'evaluations')
    .sort((a, b) => (key(a.value) < key(b.value) ? -1 : 1))
    .flatMap(({ path, value: evaluation }): Rating[] => {
      const submission = find(register, 'submissions', evaluation.submissionId);
      const letter = letterOfAirline(register, evaluation);
      const airline = submission && find(register, 'airlines', submission.airlineId);
      const player = airline && find(register, 'players', airline.playerId);
      // A defective player must not change the positions of the other airlines.
      if (!submission || !letter || months === undefined) return [];
      const timeAway = player ? timeAwayOf(register, player) : [];
      const lastDate = lastDateOf(dateOf(submission.sentAt), months, timeAway);
      return [{ path, evaluation, submission, letter, lastDate }];
    });
  const submissions = entries(register, 'submissions')
    .map(({ value }) => value)
    .sort((a, b) => (a.sentAt < b.sentAt ? -1 : 1));
  return {
    inSequence,
    ofAirlines: Map.groupBy(inSequence, ({ submission }) => submission.airlineId),
    submissions: Map.groupBy(submissions, ({ airlineId }) => airlineId),
  };
}

/** The rating that applies on a date. */
export function ratingOn(ratings: Ratings, airlineId: string, date: string): Rating | undefined {
  return ratings.ofAirlines
    .get(airlineId)
    ?.findLast(({ evaluation }) => dateOf(evaluation.acceptedAt) <= date);
}

export function conditionOn(rating: Rating | undefined, date: string): RatingCondition {
  if (rating === undefined) return 'unrated';
  return rating.lastDate < date ? 'outOfDate' : 'correct';
}

/** The last submission of an airline on a date, if it has no evaluation on that date. */
export function submissionWithoutEvaluation(
  ratings: Ratings,
  airlineId: string,
  date: string,
): Submission | undefined {
  const last = ratings.submissions.get(airlineId)?.findLast(({ sentAt }) => dateOf(sentAt) <= date);
  const hasEvaluation = ratings.ofAirlines
    .get(airlineId)
    ?.some(
      ({ submission, evaluation }) =>
        submission.id === last?.id && dateOf(evaluation.acceptedAt) <= date,
    );
  return hasEvaluation ? undefined : last;
}

export interface LetterSequence {
  readonly letterId: string;
  /** All airlines with this letter. The place is empty if the airline does not get one. */
  readonly airlines: readonly { readonly airlineId: string; readonly place: number | null }[];
}

/** Puts each airline in its position. Gives a problem if the airline before it is not there. */
function findPositions(ratings: Ratings, date: string) {
  const problems: Problem[] = [];
  const positions = new Map<string, readonly string[]>();
  for (const { path, evaluation, submission, letter } of ratings.inSequence) {
    if (dateOf(evaluation.acceptedAt) > date) break;
    const { airlineId } = submission;
    const { afterAirlineId } = evaluation;
    for (const [letterId, airlines] of positions)
      positions.set(
        letterId,
        airlines.filter((id) => id !== airlineId),
      );
    const airlines = positions.get(letter.id) ?? [];
    const isMissing = afterAirlineId !== null && !airlines.includes(afterAirlineId);
    const message = `At that time, "${afterAirlineId}" did not have the letter ${letter.label}. Thus, this airline is the last one with the letter.`;
    if (isMissing) problems.push({ path, message });
    // If there is no airline before this one, `indexOf` gives -1. Thus, this airline is the first one.
    const index = isMissing ? airlines.length : airlines.indexOf(afterAirlineId ?? '') + 1;
    positions.set(letter.id, airlines.toSpliced(index, 0, airlineId));
  }
  return { positions, problems };
}

/** Gives a place to each airline that can have one. Also gives the problems for the data report. */
export function findPlaces(register: Register, ratings: Ratings, date: string) {
  const { positions, problems } = findPositions(ratings, date);
  const getsPlace = (airlineId: string) => {
    const airline = find(register, 'airlines', airlineId);
    const status = airline && applicableStatus(register, airline, date);
    return (
      status?.getsPlace === true &&
      conditionOn(ratingOn(ratings, airlineId, date), date) === 'correct'
    );
  };
  let last = 0;
  const letters: LetterSequence[] = entries(register, 'letters')
    .map(({ value }) => value)
    .sort((a, b) => a.sequence - b.sequence)
    .map(({ id }) => ({
      letterId: id,
      airlines: (positions.get(id) ?? []).map((airlineId) => {
        if (!getsPlace(airlineId)) return { airlineId, place: null };
        last += 1;
        return { airlineId, place: last };
      }),
    }));
  return { letters, problems };
}
