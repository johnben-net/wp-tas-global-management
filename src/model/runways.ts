// The positions of the runways of an airport, and the number that can operate at the same time.
import { DEGREES_IN_CIRCLE, DEGREES_IN_HALF_CIRCLE, METERS_IN_DEGREE } from '../constants.ts';
import type { Runway } from './types.ts';

/** The limit table gives these numbers. */
export interface RunwayLimits {
  /** A shorter runway does not increase the capacity for airlines. */
  readonly length: number;
  /** Runways with almost the same direction are parallel. */
  readonly angle: number;
  /** The smallest distance for 2 parallel runways with take-offs that have no effect on each other. */
  readonly distance: number;
}

/** The angle between 2 directions, from 0 to 180 degrees. */
export function angleBetween(a: number, b: number): number {
  const angle = Math.abs(a - b) % DEGREES_IN_CIRCLE;
  return Math.min(angle, DEGREES_IN_CIRCLE - angle);
}

/** A runway has 2 directions, and one of them is sufficient. */
function areParallel(a: Runway, b: Runway, limits: RunwayLimits): boolean {
  const angle = angleBetween(a.direction, b.direction);
  return Math.min(angle, DEGREES_IN_HALF_CIRCLE - angle) <= limits.angle;
}

const inRadians = (degrees: number) => (degrees * Math.PI) / DEGREES_IN_HALF_CIRCLE;

/** A position on the globe, in degrees. */
export interface GlobePosition {
  readonly latitude: number;
  readonly longitude: number;
}

/** A position in meters from a start point. It is sufficiently accurate for one airport. */
export interface FlatPosition {
  readonly east: number;
  readonly north: number;
}

/** The degrees from one longitude to a different one. An airport can be on the 2 sides of the meridian 180. */
export function longitudeFrom(first: number, other: number): number {
  const turn = DEGREES_IN_HALF_CIRCLE + DEGREES_IN_CIRCLE;
  return ((other - first + turn) % DEGREES_IN_CIRCLE) - DEGREES_IN_HALF_CIRCLE;
}

/**
 * All positions of one airport must use the same start point. If each position has its own scale,
 * a small difference to the north becomes a large distance to the east.
 */
export function flatPosition(position: GlobePosition, start: GlobePosition): FlatPosition {
  const longitude = longitudeFrom(start.longitude, position.longitude);
  return {
    east: longitude * METERS_IN_DEGREE * Math.cos(inRadians(start.latitude)),
    north: (position.latitude - start.latitude) * METERS_IN_DEGREE,
  };
}

/** One meter in this direction. */
export function unitOf(direction: number): FlatPosition {
  const angle = inRadians(direction);
  return { east: Math.sin(angle), north: Math.cos(angle) };
}

/** The position of the middle of a runway. Empty if the source does not give it. */
export function positionOf({ latitude, longitude }: Runway): GlobePosition | null {
  return latitude === null || longitude === null ? null : { latitude, longitude };
}

/** The distances of the runways to the side of this direction, from the smallest to the largest. */
function sidesOf(runways: readonly Runway[], direction: number): number[] {
  const { east, north } = unitOf(direction);
  const positions = runways.flatMap((runway) => positionOf(runway) ?? []);
  const [start] = positions;
  if (start === undefined) return [];
  return positions
    .map((position) => flatPosition(position, start))
    .map((position) => position.east * north - position.north * east)
    .sort((a, b) => a - b);
}

/** The number of parallel runways with a sufficient distance between them. */
function parallelRunways(runway: Runway, runways: readonly Runway[], limits: RunwayLimits): number {
  const parallel = runways.filter((other) => areParallel(runway, other, limits));
  let [number, last] = [0, Number.NEGATIVE_INFINITY];
  for (const side of sidesOf(parallel, runway.direction)) {
    if (side - last < limits.distance) continue;
    number += 1;
    last = side;
  }
  // The source does not give the position of some runways. Together, they count as one more runway.
  return parallel.some((other) => positionOf(other) === null) ? number + 1 : number;
}

/** The longest runway always counts, because a small airport can have only a short one. */
export function countRunways(runways: readonly Runway[], limits: RunwayLimits): number | null {
  if (runways.length === 0) return null;
  const long = runways.filter(({ length }) => (length ?? 0) >= limits.length);
  return Math.max(1, ...long.map((runway) => parallelRunways(runway, long, limits)));
}
