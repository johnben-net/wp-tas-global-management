// The flights of an airline in one day. The form gives only the movements at its hubs.
import { DIRECTIONS_OF_ROUTE, MOVEMENTS_IN_FLIGHT } from '../constants.ts';
import { divide, multiply } from './numbers.ts';

export interface Network {
  /** The daily movements at all the hubs. */
  readonly movements: number | null;
  /** The number of hubs that have movements. */
  readonly hubs: number;
  readonly routes: number | null;
}

/**
 * A flight between 2 hubs is in the movements 2 times. Thus, this function subtracts an estimate of these flights.
 * `hubRouteFlights` compares the flights on a route between 2 hubs with the flights on an average route.
 */
export function flightsOf(
  { movements, hubs, routes }: Network,
  hubRouteFlights: number | null,
): number | null {
  // Each hub can have a route to each other hub. The 2 directions are one route.
  const hubRoutes = (hubs * (hubs - 1)) / DIRECTIONS_OF_ROUTE;
  if (hubRoutes === 0) return movements;
  const countedAgain = divide(multiply(hubRoutes, hubRouteFlights), routes);
  if (countedAgain === null) return null;
  return divide(movements, Math.min(1 + countedAgain, MOVEMENTS_IN_FLIGHT));
}
