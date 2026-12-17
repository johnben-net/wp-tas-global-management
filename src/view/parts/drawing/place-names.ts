// Finds the location of the name at each end of a line. A name is not above a line or a different name.
import { type Box, hasSpace, isInside } from '../boxes.ts';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Size {
  readonly width: number;
  readonly height: number;
}

export type Line = readonly [Point, Point];

const STEPS = [-2, -1, 0, 1, 2].map((step) => step / 2);
/** The locations around an end. A distance of 1 from the center of a name is one half of its dimensions. */
const SIDES = STEPS.flatMap((x) => STEPS.map((y) => ({ x, y }))).filter(
  ({ x, y }) => Math.max(Math.abs(x), Math.abs(y)) === 1,
);
/** The name touches the end, or there is a small space between them. */
const DISTANCES = [1, 2];

function boxAt({ x, y }: Point, { width, height }: Size): Box {
  return {
    left: x - width / 2,
    top: y - height / 2,
    right: x + width / 2,
    bottom: y + height / 2,
  };
}

/** Tells if a part of the line is in the box. A line that only touches an edge is not in the box. */
function isIn(box: Box, [start, end]: Line): boolean {
  let [first, last] = [0, 1];
  const axes = [
    { from: start.x, move: end.x - start.x, low: box.left, high: box.right },
    { from: start.y, move: end.y - start.y, low: box.top, high: box.bottom },
  ];
  for (const { from, move, low, high } of axes) {
    if (move === 0 && (from <= low || from >= high)) return false;
    if (move === 0) continue;
    const [enter, leave] = [(low - from) / move, (high - from) / move];
    first = Math.max(first, Math.min(enter, leave));
    last = Math.min(last, Math.max(enter, leave));
  }
  return first < last;
}

/**
 * Each line has 2 names, and their dimensions are in the same sequence. The best location is in the
 * direction of the line. A name has no location if there is no free space near its end.
 */
export function placeNames(
  lines: readonly Line[],
  sizes: readonly Size[],
  { width, height }: Size,
): (Point | null)[] {
  const area = { left: 0, top: 0, right: width, bottom: height };
  const used: Box[] = [];
  const placeAt = (end: Point, other: Point, size: Size): Point | null => {
    const length = Math.hypot(end.x - other.x, end.y - other.y);
    const quality = ({ x, y }: Point) =>
      (x * (end.x - other.x) + y * (end.y - other.y)) / (length * Math.hypot(x, y));
    const sides = SIDES.toSorted((a, b) => quality(b) - quality(a));
    const box = DISTANCES.flatMap((distance) =>
      sides.map(({ x, y }) =>
        boxAt(
          {
            x: end.x + (distance * x * size.width) / 2,
            y: end.y + (distance * y * size.height) / 2,
          },
          size,
        ),
      ),
    ).find(
      (place) =>
        isInside(place, area) && hasSpace(place, used) && !lines.some((line) => isIn(place, line)),
    );
    if (box === undefined) return null;
    used.push(box);
    // A font with dots is sharp only at a full number of pixels.
    return { x: Math.round(box.left), y: Math.round(box.top) };
  };
  const ends = lines.flatMap(([start, end]) => [[start, end] as const, [end, start] as const]);
  return ends.map(([end, other], index) => {
    const size = sizes[index];
    return size ? placeAt(end, other, size) : null;
  });
}

/** The largest lines that the area can contain. Each end is at a full number of pixels, because the names have a font with dots. */
export function fitLines(lines: readonly Line[], drawing: Size, area: Box): Line[] {
  const [width, height] = [area.right - area.left, area.bottom - area.top];
  const scale = Math.min(width / drawing.width, height / drawing.height);
  const left = area.left + (width - drawing.width * scale) / 2;
  const top = area.top + (height - drawing.height * scale) / 2;
  const move = ({ x, y }: Point) => ({
    x: Math.round(left + x * scale),
    y: Math.round(top + y * scale),
  });
  return lines.map(([start, end]) => [move(start), move(end)] as const);
}
