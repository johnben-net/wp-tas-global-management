// The points and the lines that a globe shows.
import type { LevelMark, Named } from './names.ts';
import { divide } from './numbers.ts';
import { find, type Register, rowsOn } from './register.ts';
import type { OpenRegister } from './results.ts';
import { routeListIn } from './submissions.ts';
import type { CongestionName, LayerId, Submission } from './types.ts';

/** These 2 values are in degrees. */
export interface Position {
  readonly latitude: number;
  readonly longitude: number;
}

export interface GlobePoint extends Named {
  readonly position: Position;
  /** The dimension of the symbol, from 0 to 1. The area of the symbol then agrees with the movements. */
  readonly scale: number;
  /** Empty if there is no congestion. */
  readonly level: CongestionName | null;
}

export interface GlobeLine {
  readonly from: Position;
  readonly to: Position;
}

/** All that a globe shows. */
export interface GlobeData {
  readonly points: readonly GlobePoint[];
  readonly lines: readonly GlobeLine[];
  /** The globe moves until it shows these positions. It moves again only if the identifier changes. */
  readonly target: { readonly id: string; readonly positions: readonly Position[] };
  /** The points that are important at this time. Empty if all points are important. */
  readonly importantIds: readonly string[] | null;
  readonly selectedId: string | null;
}

interface Airport extends Named {
  readonly movements: number;
  readonly level: LevelMark | null;
}

function positionOf(register: Register, airportId: string): Position | null {
  const row = find(register, 'airports', airportId);
  return row ? { latitude: row.latitude, longitude: row.longitude } : null;
}

/** The airport with the most movements has the largest symbol. */
export function pointsOf(register: Register, airports: readonly Airport[]): GlobePoint[] {
  const largest = Math.max(...airports.map(({ movements }) => movements));
  return airports.flatMap(({ id, label, movements, level }) => {
    const position = positionOf(register, id);
    if (position === null) return [];
    const scale = Math.sqrt(divide(movements, largest) ?? 0);
    return [{ id, label, position, scale, level: level?.function ?? null }];
  });
}

/** The routes of a submission. It has no lines if the player did not give a route list. */
export function routeLinesOf(register: Register, submission: Submission | undefined): GlobeLine[] {
  const routes = submission ? (routeListIn(register, submission) ?? []) : [];
  return routes.flatMap(({ fromAirportId, toAirportId }) => {
    const [from, to] = [fromAirportId, toAirportId].map((id) => positionOf(register, id));
    return from && to ? [{ from, to }] : [];
  });
}

/** The globe then shows the points and the 2 ends of each line. */
export function targetOf(
  id: string,
  points: readonly GlobePoint[],
  lines: readonly GlobeLine[],
): GlobeData['target'] {
  const ends = lines.flatMap(({ from, to }) => [from, to]);
  return { id, positions: [...points.map(({ position }) => position), ...ends] };
}

/** The items that a globe shows when a person opens the page. The layer table selects them. */
export const firstLayers = ({ register, results }: OpenRegister): readonly LayerId[] =>
  rowsOn(register, 'layers', results.date)
    .filter(({ isShownFirst }) => isShownFirst)
    .map(({ id }) => id);
