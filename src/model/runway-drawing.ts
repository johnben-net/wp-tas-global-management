// The lines and the names for a drawing of the runways of one airport.
import { flatPosition, type GlobePosition, positionOf, unitOf } from './runways.ts';
import type { Runway } from './types.ts';

/** A position in the drawing, in meters from the corner at the top left. */
export interface DrawingPoint {
  readonly x: number;
  readonly y: number;
}

/** One end of a line, and the name near it. */
export interface DrawingEnd extends DrawingPoint {
  readonly name: string;
}

export interface Drawing {
  readonly width: number;
  readonly height: number;
  readonly lines: readonly (readonly [DrawingEnd, DrawingEnd])[];
}

/** The 2 ends of a runway on a flat map. The north is at the top. Empty if the source does not give them. */
function lineOf(runway: Runway, airport: GlobePosition): Drawing['lines'] {
  const position = positionOf(runway);
  if (position === null || runway.length === null) return [];
  const middle = flatPosition(position, airport);
  const { east, north } = unitOf(runway.direction);
  const endAt = (name: string, distance: number): DrawingEnd => ({
    name,
    x: middle.east + east * distance,
    y: -(middle.north + north * distance),
  });
  return [[endAt(runway.start, -runway.length / 2), endAt(runway.end, runway.length / 2)]];
}

/** Empty if the position of one runway is missing, because the drawing then is not correct. */
export function drawRunways(runways: readonly Runway[]): Drawing | null {
  const [airport] = runways.flatMap((runway) => positionOf(runway) ?? []);
  if (airport === undefined) return null;
  const lines = runways.flatMap((runway) => lineOf(runway, airport));
  if (lines.length === 0 || lines.length < runways.length) return null;
  const ends = lines.flat();
  const [xs, ys] = [ends.map(({ x }) => x), ends.map(({ y }) => y)];
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const move = ({ name, x, y }: DrawingEnd) => ({ name, x: x - left, y: y - top });
  return {
    width: Math.max(...xs) - left,
    height: Math.max(...ys) - top,
    lines: lines.map(([start, end]) => [move(start), move(end)] as const),
  };
}
