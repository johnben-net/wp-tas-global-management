// The number of runways of an airport that can operate at the same time.

export interface Runway {
  readonly length: number;
  /** The direction in degrees. A runway has 2 directions, and one of them is sufficient. */
  readonly direction: number;
  /** The middle of the runway, in meters from the equator and from the meridian 0. Empty if the source does not give it. */
  readonly middle: { readonly east: number; readonly north: number } | null;
}

/** A shorter runway does not increase the capacity for airlines. */
const SMALLEST_LENGTH = 1500;
/** Runways with almost the same direction are parallel. */
const LARGEST_ANGLE = 15;
/** The smallest distance for 2 parallel runways with take-offs that have no effect on each other. */
const SMALLEST_DISTANCE = 760;

function angleBetween(a: Runway, b: Runway): number {
  const angle = Math.abs(a.direction - b.direction) % 180;
  return Math.min(angle, 180 - angle);
}

/** The distance of a runway to the side of the direction. */
function sideOf({ middle }: Runway, direction: number): number {
  const angle = (direction * Math.PI) / 180;
  return middle ? middle.east * Math.cos(angle) - middle.north * Math.sin(angle) : 0;
}

/** The number of parallel runways with a sufficient distance between them. */
function parallelRunways(first: Runway, runways: readonly Runway[]): number {
  const sides = runways
    .filter((runway) => angleBetween(first, runway) <= LARGEST_ANGLE)
    .map((runway) => sideOf(runway, first.direction))
    .sort((a, b) => a - b);
  let [number, last] = [0, Number.NEGATIVE_INFINITY];
  for (const side of sides) {
    if (side - last < SMALLEST_DISTANCE) continue;
    number += 1;
    last = side;
  }
  return number;
}

/** The longest runway always counts, because a small airport can have only a short one. */
export function countRunways(runways: readonly Runway[]): number | null {
  if (runways.length === 0) return null;
  const long = runways.filter(({ length }) => length >= SMALLEST_LENGTH);
  return Math.max(1, ...long.map((runway) => parallelRunways(runway, long)));
}
