// The airports where the airlines together have more movements than the capacity.
import { limitOf } from './limits.ts';
import { type AirportResult, examineAirports } from './market.ts';
import type { Ratings } from './ratings.ts';
import { entries, find, type Register } from './register.ts';
import { timeAwayOf } from './status.ts';
import { dateOf, lastDateOf, lastOf, startOf } from './time.ts';

/** One airline at one of these airports. */
export interface AirportConflict {
  readonly airportId: string;
  readonly airlineId: string;
  /** The movements that the airline has more than its fair share. */
  readonly excess: number;
  /** The date when the problem started for this airline. */
  readonly startDate: string;
  /** The dates of the time to correct the problem. */
  readonly firstDate: string;
  readonly lastDate: string;
}

/** This does not include an airport with only one airline. The evaluation of that airline shows the problem. */
function airlinesInConflict(airport: AirportResult | undefined) {
  const airlines = (airport?.airlines ?? []).filter(({ movements }) => movements > 0);
  return airport?.fairShare == null || airlines.length <= 1 ? [] : airlines;
}

export function findConflicts(
  register: Register,
  ratings: Ratings,
  date: string,
): AirportConflict[] {
  const limit = limitOf(register, 'correctionMonths');
  if (limit === undefined) return [];
  const known = new Map<string, ReadonlyMap<string, AirportResult>>();
  const airportsOn = (on: string) => {
    const airports = known.get(on) ?? examineAirports(register, ratings, on);
    known.set(on, airports);
    return airports;
  };
  const changeDates = [
    ...ratings.inSequence.map(({ evaluation }) => evaluation.acceptedAt),
    ...[...entries(register, 'airlines'), ...entries(register, 'players')].flatMap(({ value }) =>
      value.statusChanges.map(({ at }) => at),
    ),
  ].map(dateOf);

  return [...airportsOn(date).values()].flatMap((airport) =>
    airlinesInConflict(airport).flatMap(({ airlineId, excess }) => {
      const airline = find(register, 'airlines', airlineId);
      const player = airline && find(register, 'players', airline.playerId);
      const startDate = startOf(changeDates, date, (on) =>
        airlinesInConflict(airportsOn(on).get(airport.id)).some(
          (other) => other.airlineId === airlineId,
        ),
      );
      const firstDate = lastOf(startDate, limit.startDate);
      const timeAway = player ? timeAwayOf(register, player) : [];
      const lastDate = lastDateOf(firstDate, limit.value, timeAway);
      return [{ airportId: airport.id, airlineId, excess, startDate, firstDate, lastDate }];
    }),
  );
}
