// The number of runways of an airport that can operate at the same time.
import { DEGREES_IN_HALF_CIRCLE } from '../src/constants.ts';

export interface Runway {
  readonly length: number;
  /** The direction in degrees. A runway has 2 directions, and one of them is sufficient. */
  readonly direction: number;
  /** The middle of the runway, in meters from the equator and from the meridian 0. Empty if the source does not give it. */
  readonly middle: { readonly east: number; readonly north: number } | null;
}

/** The limit table gives these numbers. */
export interface RunwayLimits {
  /** A shorter runway does not increase the capacity for airlines. */
  readonly length: number;
  /** Runways with almost the same direction are parallel. */
  readonly angle: number;
  /** The smallest distance for 2 parallel runways with take-offs that have no effect on each other. */
  readonly distance: number;
}

function angleBetween(a: Runway, b: Runway): number {
  const angle = Math.abs(a.direction - b.direction) % DEGREES_IN_HALF_CIRCLE;
  return Math.min(angle, DEGREES_IN_HALF_CIRCLE - angle);
}

/** The distance of a runway to the side of the direction. */
function sideOf({ middle }: Runway, direction: number): number {
  const angle = (direction * Math.PI) / DEGREES_IN_HALF_CIRCLE;
  return middle ? middle.east * Math.cos(angle) - middle.north * Math.sin(angle) : 0;
}

/** The number of parallel runways with a sufficient distance between them. */
function parallelRunways(first: Runway, runways: readonly Runway[], limits: RunwayLimits): number {
  const sides = runways
    .filter((runway) => angleBetween(first, runway) <= limits.angle)
    .map((runway) => sideOf(runway, first.direction))
    .sort((a, b) => a - b);
  let [number, last] = [0, Number.NEGATIVE_INFINITY];
  for (const side of sides) {
    if (side - last < limits.distance) continue;
    number += 1;
    last = side;
  }
  return number;
}

/** The longest runway always counts, because a small airport can have only a short one. */
export function countRunways(runways: readonly Runway[], limits: RunwayLimits): number | null {
  if (runways.length === 0) return null;
  const long = runways.filter(({ length }) => length >= limits.length);
  return Math.max(1, ...long.map((runway) => parallelRunways(runway, long, limits)));
}
