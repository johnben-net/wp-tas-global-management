// Counts the stands of an airport on the map of OpenStreetMap.
import { numberOfLimit } from '../src/model/limits.ts';
import { total } from '../src/model/numbers.ts';
import type { Register } from '../src/model/register.ts';
import { type FlatPosition, flatPosition, type GlobePosition } from '../src/model/runways.ts';

interface MapPoint {
  readonly lat: number;
  readonly lon: number;
}

/** A point or a line of the map, in the format of the Overpass API. */
export type MapElement = Partial<MapPoint> & {
  readonly type: string;
  readonly id: number;
  readonly tags: Readonly<Record<string, string>>;
  /** The points of a line */
  readonly geometry?: readonly MapPoint[];
};

/** Distances in meters */
export interface StandLimits {
  /** Two positions with a smaller distance between them are one stand. */
  readonly stand: number;
  /** A stand can have more than one line. They have the same number, and this is their largest distance. */
  readonly number: number;
  /** A line touches a different line if the distance is not larger. */
  readonly line: number;
}

interface Line {
  /** Empty if the map does not give the number of the stand. */
  readonly number: string | null;
  readonly points: readonly FlatPosition[];
}

interface Position {
  readonly number: string | null;
  readonly point: FlatPosition;
}

const STAND = 'parking_position';

/** The lines 136L, 136, and 136R are for different aircraft on the same stand. */
const NUMBER = /^[A-Z]*\d+/i;

export function limitsOfStands(register: Register): StandLimits | null {
  const stand = numberOfLimit(register, 'standDistance');
  const number = numberOfLimit(register, 'standNumberDistance');
  const line = numberOfLimit(register, 'standLineDistance');
  return stand === null || number === null || line === null ? null : { stand, number, line };
}

const distanceBetween = (a: FlatPosition, b: FlatPosition): number =>
  Math.hypot(a.east - b.east, a.north - b.north);

/** The distance from a point to the part of a line between 2 points. */
function distanceToPart(point: FlatPosition, start: FlatPosition, end: FlatPosition): number {
  const [east, north] = [end.east - start.east, end.north - start.north];
  const square = east ** 2 + north ** 2;
  const along = (point.east - start.east) * east + (point.north - start.north) * north;
  const share = square === 0 ? 0 : Math.min(1, Math.max(0, along / square));
  return distanceBetween(point, {
    east: start.east + share * east,
    north: start.north + share * north,
  });
}

const touches = (point: FlatPosition, { points }: Line, distance: number): boolean =>
  points.some((end, index) => {
    const start = points[index - 1];
    return start !== undefined && distanceToPart(point, start, end) <= distance;
  });

/** The points of an element, or only one point. The result is empty if the map does not give them. */
export function pointsOfElement({ lat, lon, geometry }: MapElement): GlobePosition[] {
  const points = geometry ?? (lat === undefined || lon === undefined ? [] : [{ lat, lon }]);
  return points.map((point) => ({ latitude: point.lat, longitude: point.lon }));
}

/** The middle of some points */
const middleOf = (points: readonly FlatPosition[]): FlatPosition => ({
  east: total(points.map(({ east }) => east)) / points.length,
  north: total(points.map(({ north }) => north)) / points.length,
});

/**
 * An aircraft stops at the end of a line that does not touch a different line. Thus, a line that only
 * connects a stand with a taxiway does not count. If an aircraft goes through a stand, the 2 ends
 * touch a line, and only its number shows that it is a stand. If the first point is also the last one,
 * the line goes around the stand.
 */
function positionsOf(line: Line, others: readonly Line[], limits: StandLimits): Position[] {
  const { number, points } = line;
  const [first, last] = [points[0], points.at(-1)];
  if (first === undefined || last === undefined) return [];
  if (distanceBetween(first, last) === 0)
    return [{ number, point: points.length === 1 ? first : middleOf(points.slice(1)) }];
  const [end, ...more] = [first, last].filter(
    (point) => !others.some((other) => touches(point, other, limits.line)),
  );
  if (end !== undefined && more.length === 0) return [{ number, point: end }];
  return end === undefined && number === null ? [] : [{ number, point: middleOf([first, last]) }];
}

/** All lines of one stand with the same number are near each other. Thus, a row of stands is not one stand. */
function isAtStand(position: Position, stand: readonly Position[], limits: StandLimits): boolean {
  const distances = stand.map(({ point }) => distanceBetween(position.point, point));
  const hasNumber =
    position.number !== null && stand.some(({ number }) => number === position.number);
  return (
    distances.some((distance) => distance < limits.stand) ||
    (hasNumber && distances.every((distance) => distance < limits.number))
  );
}

/** The elements are the stands and the taxiways of one airport. `start` is the position of the airport. */
export function countStands(
  elements: readonly MapElement[],
  start: GlobePosition,
  limits: StandLimits,
): number {
  const lines = elements.map((element) => {
    const name = element.tags.ref ?? element.tags.name ?? '';
    return {
      isStand: element.tags.aeroway === STAND,
      number: NUMBER.exec(name.replaceAll(' ', ''))?.[0].toUpperCase() ?? null,
      points: pointsOfElement(element).map((point) => flatPosition(point, start)),
    };
  });
  const positions = lines
    .filter(({ isStand }) => isStand)
    .flatMap((line) =>
      positionsOf(
        line,
        lines.filter((other) => other !== line),
        limits,
      ),
    );
  let stands: Position[][] = [];
  for (const position of positions) {
    const [same = [], other = []] = [true, false].map((isSame) =>
      stands.filter((stand) => isAtStand(position, stand, limits) === isSame),
    );
    stands = [...other, [...same.flat(), position]];
  }
  return stands.length;
}
