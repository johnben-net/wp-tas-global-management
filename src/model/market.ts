// The fleet, the movements, the shares, and the congestion.
import { DAYS_IN_YEAR, DIRECTIONS_OF_ROUTE, MOVEMENTS_IN_FLIGHT } from '../constants.ts';
import { type SizeShare, sizesOf } from './aircraft-sizes.ts';
import { type Capacity, capacityOf, fairShareOf } from './airport-capacity.ts';
import { examineChanges, type SubmissionChanges } from './changes.ts';
import { flightsOf } from './flights.ts';
import { numberOfLimit } from './limits.ts';
import { divide, total } from './numbers.ts';
import { type Ratings, ratingOn } from './ratings.ts';
import { entries, find, type Register } from './register.ts';
import { applicableStatus } from './status.ts';
import {
  countryIn,
  fleetIn,
  fleetSizeIn,
  hubsIn,
  movementsIn,
  nameIn,
  routesIn,
} from './submissions.ts';
import type { Submission } from './types.ts';

export interface HubResult {
  readonly airportId: string;
  readonly movements: number;
  readonly isActive: boolean;
  /** Tells if this airline has more movements than the capacity without the other airlines. */
  readonly isMoreThanCapacity: boolean;
  readonly airportShare: number | null;
  /** The airport with the movements of this submission. */
  readonly airport: AirportResult;
}

export interface Profile {
  readonly submissionId: string;
  readonly sentAt: string;
  readonly name: string | null;
  readonly countryId: string | null;
  readonly fleetSize: number | null;
  /** The number and the share of the aircraft of each size */
  readonly aircraftSizes: readonly SizeShare[] | null;
  readonly movements: number | null;
  readonly routes: number | null;
  /** An estimate, because the form does not give the flights between 2 hubs. */
  readonly flights: number | null;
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

export interface AirportShare extends ShareResult {
  readonly movements: number;
  /** The movements that the airline has more than its fair share. */
  readonly excess: number;
}

export interface AirportResult extends Capacity {
  readonly id: string;
  /** The movements of all airlines of the register at this airport. */
  readonly movements: number;
  readonly congestion: number | null;
  /** The largest number of movements for each airline. Empty if the capacity is sufficient. */
  readonly fairShare: number | null;
  readonly airlines: readonly AirportShare[];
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

function dailyMovementsOf(register: Register, countryId: string): number | null {
  const departures = find(register, 'countries', countryId)?.departuresInYear ?? null;
  return departures === null ? null : (departures * MOVEMENTS_IN_FLIGHT) / DAYS_IN_YEAR;
}

/** The capacity of an airport, and the shares of these airlines. */
export function examineAirport(
  register: Register,
  id: string,
  airlines: readonly { readonly airlineId: string; readonly movements: number }[],
  date: string,
): AirportResult {
  const numbers = airlines.map((airline) => airline.movements);
  const movements = total(numbers);
  const capacity = capacityOf(register, id, date);
  const fairShare = fairShareOf(capacity.dailyCapacity, numbers);
  return {
    id,
    movements,
    ...capacity,
    congestion: divide(movements, capacity.dailyCapacity),
    fairShare,
    airlines: airlines.map((airline) => ({
      airlineId: airline.airlineId,
      movements: airline.movements,
      share: divide(airline.movements, movements),
      excess: fairShare === null ? 0 : Math.max(0, airline.movements - fairShare),
    })),
  };
}

export function examineAirports(
  register: Register,
  ratings: Ratings,
  date: string,
): Map<string, AirportResult> {
  const hubs = submissionsInShares(register, ratings, date).flatMap((submission) =>
    (hubsIn(register, submission) ?? []).map(({ airportId, dailyMovements }) => ({
      airportId,
      airlineId: submission.airlineId,
      movements: dailyMovements,
    })),
  );
  return new Map(
    [...Map.groupBy(hubs, ({ airportId }) => airportId)].map(([id, airlines]) => [
      id,
      examineAirport(register, id, airlines, date),
    ]),
  );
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
  { isInShares, date }: { readonly isInShares: boolean; readonly date: string },
): Profile {
  const { id: submissionId, airlineId, sentAt } = submission;
  const hubs = (hubsIn(register, submission) ?? []).map(
    ({ airportId, dailyMovements: movements }): HubResult => {
      const others = (airports.get(airportId)?.airlines ?? []).filter(
        (airline) => airline.airlineId !== airlineId,
      );
      const all = [...others, ...(isInShares ? [{ airlineId, movements }] : [])];
      const airport = examineAirport(register, airportId, all, date);
      return {
        airportId,
        movements,
        isActive: movements > 0,
        isMoreThanCapacity: airport.dailyCapacity !== null && movements > airport.dailyCapacity,
        airportShare: isInShares ? divide(movements, airport.movements) : null,
        airport,
      };
    },
  );
  const countryId = countryIn(register, submission);
  const routes = routesIn(register, submission);
  const fleetSize = fleetSizeIn(register, submission);
  const movements = movementsIn(register, submission);
  const network = { movements, hubs: hubs.filter(({ isActive }) => isActive).length, routes };
  const flights = flightsOf(network, numberOfLimit(register, 'hubRouteFlights'));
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
    aircraftSizes: sizesOf(register, fleetIn(register, submission), fleetSize),
    movements,
    routes,
    flights,
    flightsForEachAircraft: divide(flights, fleetSize),
    flightsForEachRoute: divide(flights, routes && routes * DIRECTIONS_OF_ROUTE),
    countryShare: divide(movements, ofCountry),
    countryShareOfHubsInCountry: divide(
      movements && total(inCountry.map((hub) => hub.movements)),
      ofCountry,
    ),
    hubs,
    changes: examineChanges(register, submission),
  };
}
