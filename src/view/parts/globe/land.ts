// Reads the land areas and the borders from their file.
import type { LandFile } from '../../../model/types.ts';
import { distance, type Vector, vectorOf } from './sphere.ts';

type Line = readonly Vector[];

export interface Land {
  /** The outlines of the land areas and of their lakes. */
  readonly outlines: readonly Line[];
  readonly coasts: readonly Line[];
  readonly borders: readonly Line[];
}

/** A small globe does not use all points, because the screen cannot show all of them. */
const DETAILS: readonly { readonly radius: number; readonly smallest: number }[] = [
  { radius: 560, smallest: 0.011 },
  { radius: 1500, smallest: 0.004 },
  { radius: Number.POSITIVE_INFINITY, smallest: 0 },
];

/** A point on the edge of a flat map, at the longitude 180 or at the south pole. */
const isOnEdge = (longitude: number, latitude: number) =>
  Math.abs(longitude) > 179.9 || latitude < -89.6;

/** If the identifier is less than 0, the arc goes in the other direction. */
export const arcOf = (id: number) => (id < 0 ? ~id : id);

/** Removes the points that are too near to the point before them. The 2 ends stay. */
function simplify(line: Line, smallest: number): Line {
  let previous = line[0];
  return line.filter((point, index) => {
    const stays =
      index === 0 ||
      index === line.length - 1 ||
      previous === undefined ||
      distance(point, previous) > smallest;
    if (stays) previous = point;
    return stays;
  });
}

/** Gives the land for the radius of a globe. */
export function readLand({ scale, arcs, land, borders }: LandFile): (radius: number) => Land {
  const edge = new Set<Vector>();
  const lines = arcs.map((text): Line => {
    const steps = (text.match(/-?\d+/g) ?? []).map(Number);
    let [longitude, latitude] = [0, 0];
    return steps.flatMap((step, index) => {
      if (index % 2 === 0) {
        longitude += step / scale;
        return [];
      }
      latitude += step / scale;
      const point = vectorOf({ longitude, latitude });
      if (isOnEdge(longitude, latitude)) edge.add(point);
      return [point];
    });
  });

  // A globe has no edge. Thus, the coast does not include the lines on the edge of the flat map.
  const withoutEdge = (line: Line): readonly Line[] =>
    line
      .reduce<Vector[][]>((parts, point, index) => {
        const previous = line[index - 1];
        const starts = previous === undefined || (edge.has(point) && edge.has(previous));
        if (starts) parts.push([point]);
        else parts.at(-1)?.push(point);
        return parts;
      }, [])
      .filter((part) => part.length > 1);

  const sizeOf = (line: Line) =>
    Math.max(...line.map((point) => distance(point, line[0] ?? point)));
  const isVisible = ([outline = []]: readonly (readonly number[])[], smallest: number) =>
    outline.length > 1 || sizeOf(lines[arcOf(outline[0] ?? 0)] ?? []) > smallest * 1.5;

  const details = DETAILS.map(({ radius, smallest }) => {
    const simple = lines.map((line) => simplify(line, smallest));
    const lineOf = (id: number): Line => simple[arcOf(id)] ?? [];
    const ringOf = (ring: readonly number[]): Line =>
      ring.flatMap((id) => (id < 0 ? lineOf(id).toReversed() : lineOf(id)).slice(0, -1));
    const visible = land.filter((area) => isVisible(area, smallest));
    const coasts = [...new Set(visible.flat(2).map(arcOf))];
    return {
      radius,
      land: {
        outlines: visible.flat().map(ringOf),
        coasts: coasts.flatMap((id) => withoutEdge(lineOf(id))),
        borders: borders.map(lineOf),
      },
    };
  });
  const empty: Land = { outlines: [], coasts: [], borders: [] };
  return (radius) => details.find((detail) => radius < detail.radius)?.land ?? empty;
}
