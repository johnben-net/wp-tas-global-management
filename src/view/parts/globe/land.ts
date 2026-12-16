// Reads the land areas and the borders from their file.
import { DEGREES_IN_HALF_CIRCLE } from '../../../constants.ts';
import type { LandFile } from '../../../model/types.ts';
import { distance, type Vector, vectorOf } from './sphere.ts';

type Line = readonly Vector[];

/** The theme gives these distances. */
interface LandSettings {
  /** The smallest distance between 2 points of a coast. */
  readonly landDetail: number;
  /** The smallest land area that shows. */
  readonly smallestIsland: number;
}

export interface Land {
  /** The outlines of the land areas and of their lakes. */
  readonly outlines: readonly Line[];
  readonly coasts: readonly Line[];
  readonly borders: readonly Line[];
}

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

/**
 * Gives the land for the radius of a globe. A small globe does not use all points, because the screen
 * cannot show all of them. The settings are distances on the screen.
 */
export function readLand({
  scale,
  arcs,
  land,
  borders,
}: LandFile): (radius: number, settings: LandSettings) => Land {
  const edge = new Set<Vector>();
  const lines = arcs.map((text): Line => {
    const steps = (text.match(/-?\d+/g) ?? []).map(Number);
    let [longitude, latitude] = [0, 0];
    return steps.flatMap((step, index) => {
      if (index % 2 === 0) {
        longitude += step;
        return [];
      }
      latitude += step;
      const point = vectorOf({ longitude: longitude / scale, latitude: latitude / scale });
      // A flat map has its 2 edges at this longitude.
      if (Math.abs(longitude) === DEGREES_IN_HALF_CIRCLE * scale) edge.add(point);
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
  const isVisible = ([outline = []]: readonly (readonly number[])[], smallestIsland: number) =>
    outline.length > 1 || sizeOf(lines[arcOf(outline[0] ?? 0)] ?? []) > smallestIsland;

  const landWith = (smallest: number, smallestIsland: number): Land => {
    const simple = lines.map((line) => simplify(line, smallest));
    const lineOf = (id: number): Line => simple[arcOf(id)] ?? [];
    const ringOf = (ring: readonly number[]): Line =>
      ring.flatMap((id) => (id < 0 ? lineOf(id).toReversed() : lineOf(id)).slice(0, -1));
    const visible = land.filter((area) => isVisible(area, smallestIsland));
    const coasts = [...new Set(visible.flat(2).map(arcOf))];
    return {
      outlines: visible.flat().map(ringOf),
      coasts: coasts.flatMap((id) => withoutEdge(lineOf(id))),
      borders: borders.map(lineOf),
    };
  };
  const known = new Map<string, Land>();
  return (radius, { landDetail, smallestIsland }) => {
    // The same land applies until the globe is 2 times larger. Thus, most movements use the same land.
    const largestRadius = 2 ** Math.ceil(Math.log2(radius));
    const sizes = [landDetail / largestRadius, smallestIsland / largestRadius] as const;
    const result = known.get(String(sizes)) ?? landWith(...sizes);
    known.set(String(sizes), result);
    return result;
  };
}
