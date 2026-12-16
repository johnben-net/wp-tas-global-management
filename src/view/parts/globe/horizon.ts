// Adds the outline of a land area to a canvas. At the horizon, the outline follows the circle of the globe.
import type { Projection, ScreenPoint, Vector, View } from './sphere.ts';

/** A canvas has these functions. */
interface Path {
  readonly moveTo: (x: number, y: number) => void;
  readonly lineTo: (x: number, y: number) => void;
  readonly arc: (
    x: number,
    y: number,
    radius: number,
    start: number,
    end: number,
    goesLeft?: boolean,
  ) => void;
  readonly closePath: () => void;
}

type Location = Pick<ScreenPoint, 'x' | 'y'>;

const FULL_CIRCLE = 2 * Math.PI;

const isVisible = ({ depth }: ScreenPoint) => depth >= 0;

/** The location where the line between 2 points goes across the horizon. */
function horizonBetween(a: ScreenPoint, b: ScreenPoint): Location {
  const part = a.depth / (a.depth - b.depth);
  return { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part };
}

/** Measures how far an outline turns around the center of the globe. */
function makeTurns(view: View, first: Location) {
  const angleOf = ({ x, y }: Location) => Math.atan2(y - view.y, x - view.x);
  const turns = { angle: angleOf(first), total: 0 };
  const turnTo = (location: Location) => {
    const angle = angleOf(location);
    const turn = angle - turns.angle;
    // From one point to the subsequent one, the outline turns in the shorter direction.
    turns.total += turn - FULL_CIRCLE * Math.round(turn / FULL_CIRCLE);
    turns.angle = angle;
  };
  return { turns, turnTo };
}

/** The first point comes from behind the globe. Thus, the last point is behind it. */
function addAcrossHorizon(path: Path, points: readonly ScreenPoint[], view: View): void {
  const { x, y, radius } = view;
  const [first, last] = [points[0], points.at(-1)];
  if (first === undefined || last === undefined) return;
  const start = horizonBetween(first, last);
  const { turns, turnTo } = makeTurns(view, start);
  let end = { ...turns };
  let isInverted = false;
  path.moveTo(start.x, start.y);
  points.forEach((point, index) => {
    const next = points[(index + 1) % points.length] ?? point;
    turnTo(point);
    if (isVisible(point)) path.lineTo(point.x, point.y);
    if (isVisible(point) === isVisible(next)) return;
    const location = horizonBetween(point, next);
    turnTo(location);
    if (isVisible(point)) {
      path.lineTo(location.x, location.y);
      end = { ...turns };
      return;
    }
    // The outline comes back. The circle must turn as much as the outline turned behind the globe.
    const turn = turns.total - end.total;
    const part = turn % FULL_CIRCLE;
    path.arc(x, y, radius, end.angle, end.angle + part, part < 0);
    if (Math.trunc(turn / FULL_CIRCLE) % 2 !== 0) isInverted = !isInverted;
  });
  path.closePath();
  // The land is on the right side. Thus, a full turn to the left goes around the center of the other side.
  if (turns.total < -Math.PI) isInverted = !isInverted;
  if (!isInverted) return;
  path.moveTo(x + radius, y);
  path.arc(x, y, radius, 0, FULL_CIRCLE);
  path.closePath();
}

/**
 * Each outline goes to the right around its land, as in the land file. The canvas must fill the path with
 * the rule "evenodd", because a land area can contain lakes. Each lake is one more outline.
 */
export function addOutline(
  path: Path,
  outline: readonly Vector[],
  projection: Projection,
  view: View,
): void {
  const points = outline.map(projection);
  const first = points.findIndex(
    (point, index) => isVisible(point) && !isVisible(points.at(index - 1) ?? point),
  );
  if (first >= 0) {
    addAcrossHorizon(path, [...points.slice(first), ...points.slice(0, first)], view);
    return;
  }
  const [start] = points;
  if (start === undefined || !isVisible(start)) return;
  path.moveTo(start.x, start.y);
  for (const { x, y } of points) path.lineTo(x, y);
  path.closePath();
}
