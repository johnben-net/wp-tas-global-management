// The fleet, the movements, the shares, and the congestion.
import { examineChanges, type SubmissionChanges } from './changes.ts';
import { divide, total } from './numbers.ts';
import { type Ratings, ratingOn } from './ratings.ts';
import { entries, find, type Register } from './register.ts';
import { applicableStatus } from './status.ts';
import { countryIn, fleetSizeIn, hubsIn, movementsIn, nameIn, routesIn } from './submissions.ts';
import type { Submission } from './types.ts';

export interface HubResult {
  readonly airportId: string;
  readonly movements: number;
  readonly isActive: boolean;
  /** The movements of all airlines of the register at this airport. */
  readonly airportMovements: number;
  readonly airportShare: number | null;
  readonly dailyCapacity: number | null;
  readonly congestion: number | null;
}

export interface Profile {
  readonly submissionId: string;
  readonly sentAt: string;
  readonly name: string | null;
  readonly countryId: string | null;
  readonly fleetSize: number | null;
  readonly movements: number | null;
  readonly routes: number | null;
  readonly flightsForEachAircraft: number | null;
  readonly flightsForEachRoute: number | null;
  readonly countryShare: number | null;
  readonly countryShareOfHubsInCountry: number | null;
  readonly hubs: readonly HubResult[];
  readonly changes: SubmissionChanges | null;
}

export interface ShareResult {
  readonly airlineId: string;
  readonly movements: number | null;
  readonly share: number | null;
}

export interface AirportResult {
  readonly id: string;
  readonly movements: number;
  readonly dailyCapacity: number | null;
  readonly congestion: number | null;
  readonly airlines: readonly ShareResult[];
}

export interface CountryResult {
  readonly id: string;
  /** The daily movements of the country in the real world. */
  readonly dailyMovements: number | null;
  /** The daily movements of all airlines of the register from this country. */
  readonly movements: number;
  readonly share: number | null;
  readonly airlines: readonly ShareResult[];
}

/** The applicable submission of each airline that is in the shares. */
function submissionsInShares(register: Register, ratings: Ratings, date: string) {
  return entries(register, 'airlines').flatMap(({ value: airline }) => {
    const submission = ratingOn(ratings, airline.id, date)?.submission;
    const isInShares = applicableStatus(register, airline, date)?.isInShares;
    return submission && isInShares ? [submission] : [];
  });
}

/** One flight has one take-off and one landing. Thus, one departure in a year is 2 movements. */
function dailyMovementsOf(register: Register, countryId: string): number | null {
  const departures = find(register, 'countries', countryId)?.departuresInYear ?? null;
  return departures === null ? null : (departures * 2) / 365;
}

export function examineAirports(
  register: Register,
  ratings: Ratings,
  date: string,
): Map<string, AirportResult> {
  const hubs = submissionsInShares(register, ratings, date).flatMap((submission) =>
    (hubsIn(register, submission) ?? []).map((hub) => ({
      ...hub,
      airlineId: submission.airlineId,
    })),
  );
  const results = [...Map.groupBy(hubs, ({ airportId }) => airportId)].map(
    ([id, airlines]): [string, AirportResult] => {
      const movements = total(airlines.map(({ dailyMovements }) => dailyMovements));
      const dailyCapacity = find(register, 'airports', id)?.dailyCapacity ?? null;
      const shares = airlines.map(({ airlineId, dailyMovements }) => ({
        airlineId,
        movements: dailyMovements,
        share: divide(dailyMovements, movements),
      }));
      const congestion = divide(movements, dailyCapacity);
      return [id, { id, movements, dailyCapacity, congestion, airlines: shares }];
    },
  );
  return new Map(results);
}

export function examineCountries(
  register: Register,
  ratings: Ratings,
  date: string,
): Map<string, CountryResult> {
  const submissions = submissionsInShares(register, ratings, date);
  const groups = Map.groupBy(submissions, (submission) => countryIn(register, submission));
  const results = [...groups].flatMap(([id, group]): [string, CountryResult][] => {
    if (id === null) return [];
    const dailyMovements = dailyMovementsOf(register, id);
    const airlines = group.map((submission) => {
      const movements = movementsIn(register, submission);
      const share = divide(movements, dailyMovements);
      return { airlineId: submission.airlineId, movements, share };
    });
    const movements = total(airlines.map((airline) => airline.movements ?? 0));
    const share = divide(movements, dailyMovements);
    return [[id, { id, dailyMovements, movements, share, airlines }]];
  });
  return new Map(results);
}

/** The profile of an airline with one submission. The other airlines have their applicable submissions. */
export function makeProfile(
  register: Register,
  airports: ReadonlyMap<string, AirportResult>,
  submission: Submission,
  isInShares: boolean,
): Profile {
  const { id: submissionId, airlineId, sentAt } = submission;
  const hubs = (hubsIn(register, submission) ?? []).map(
    ({ airportId, dailyMovements }): HubResult => {
      const others = (airports.get(airportId)?.airlines ?? []).filter(
        (airline) => airline.airlineId !== airlineId,
      );
      const airportMovements =
        total(others.map(({ movements }) => movements ?? 0)) + (isInShares ? dailyMovements : 0);
      const dailyCapacity = find(register, 'airports', airportId)?.dailyCapacity ?? null;
      return {
        airportId,
        movements: dailyMovements,
        isActive: dailyMovements > 0,
        airportMovements,
        airportShare: isInShares ? divide(dailyMovements, airportMovements) : null,
        dailyCapacity,
        congestion: divide(airportMovements, dailyCapacity),
      };
    },
  );
  const countryId = countryIn(register, submission);
  const routes = routesIn(register, submission);
  const fleetSize = fleetSizeIn(register, submission);
  const movements = movementsIn(register, submission);
  const ofCountry = isInShares && countryId ? dailyMovementsOf(register, countryId) : null;
  const inCountry = hubs.filter(
    ({ airportId }) => find(register, 'airports', airportId)?.countryId === countryId,
  );
  return {
    submissionId,
    sentAt,
    name: nameIn(register, submission),
    countryId,
    fleetSize,
    movements,
    routes,
    flightsForEachAircraft: divide(movements, fleetSize),
    flightsForEachRoute: divide(movements, routes && routes * 2),
    countryShare: divide(movements, ofCountry),
    countryShareOfHubsInCountry: divide(
      movements && total(inCountry.map((hub) => hub.movements)),
      ofCountry,
    ),
    hubs,
    changes: examineChanges(register, submission),
  };
}
