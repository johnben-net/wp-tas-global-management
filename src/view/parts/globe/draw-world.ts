// Draws the globe, its land areas, and the routes.
import { addOutline } from './horizon.ts';
import type { Land } from './land.ts';
import type { Pen, Surface } from './pens.ts';
import { projectionOf, type Vector, type View, vectorOf } from './sphere.ts';

type Line = readonly Vector[];

/** A canvas is much slower if one path contains all lines. */
const LINES_IN_PATH = 50;

const steps = (first: number, last: number, size: number) =>
  Array.from({ length: (last - first) / size + 1 }, (_, index) => first + index * size);
/** One line for each 30 degrees */
const GRID: readonly Line[] = [
  ...steps(-180, 150, 30).map((longitude) =>
    steps(-80, 80, 4).map((latitude) => vectorOf({ latitude, longitude })),
  ),
  ...steps(-60, 60, 30).map((latitude) =>
    steps(-180, 180, 4).map((longitude) => vectorOf({ latitude, longitude })),
  ),
];

function drawLines(
  context: CanvasRenderingContext2D,
  lines: readonly Line[],
  view: View,
  { line: color, width, distances }: Pen,
): void {
  const projection = projectionOf(view);
  context.strokeStyle = color;
  context.lineWidth = width;
  context.setLineDash([...distances]);
  for (let first = 0; first < lines.length; first += LINES_IN_PATH) {
    context.beginPath();
    for (const line of lines.slice(first, first + LINES_IN_PATH)) {
      let continues = false;
      for (const point of line) {
        const { x, y, depth } = projection(point);
        if (depth >= 0 && continues) context.lineTo(x, y);
        else if (depth >= 0) context.moveTo(x, y);
        continues = depth >= 0;
      }
    }
    context.stroke();
  }
  context.setLineDash([]);
}

/** The land areas have a pattern of dots. If the dots are sufficiently large, the areas are full. */
export function makeLandPattern({
  context,
  pixels,
  pens: { land },
}: Surface): CanvasPattern | null {
  const [space = land.width] = land.distances;
  const [dot, size] = [land.width, space].map((value) => Math.max(1, Math.round(value * pixels)));
  if (dot === undefined || size === undefined) return null;
  const tile = document.createElement('canvas');
  tile.width = size;
  tile.height = size;
  const tileContext = tile.getContext('2d');
  if (tileContext === null) return null;
  tileContext.fillStyle = land.fill;
  tileContext.fillRect(0, 0, dot, dot);
  const middle = Math.floor(size / 2);
  tileContext.fillRect(middle, middle, dot, dot);
  const pattern = context.createPattern(tile, 'repeat');
  pattern?.setTransform(new DOMMatrix().scale(1 / pixels));
  return pattern;
}

interface World {
  readonly land: Land | null;
  readonly landPattern: CanvasPattern | null;
  readonly showsBorders: boolean;
  readonly routes: readonly Line[];
  /** The ends of the routes. Each airport is in the list one time. */
  readonly stops: readonly Vector[];
}

export function drawWorld(
  { context, pens }: Surface,
  view: View,
  { land, landPattern, showsBorders, routes, stops }: World,
): void {
  const { x, y, radius } = view;
  const projection = projectionOf(view);
  context.lineJoin = 'round';
  context.beginPath();
  context.arc(x, y, radius, 0, 2 * Math.PI);
  context.fillStyle = pens.sea.fill;
  context.fill();
  drawLines(context, GRID, view, pens.grid);
  if (land) {
    context.beginPath();
    for (const outline of land.outlines) addOutline(context, outline, projection, view);
    // The sea first, because the grid must not be below the dots
    context.fill('evenodd');
    context.fillStyle = landPattern ?? pens.land.fill;
    context.fill('evenodd');
    if (showsBorders) drawLines(context, land.borders, view, pens.border);
    drawLines(context, land.coasts, view, pens.coast);
  }
  context.beginPath();
  context.arc(x, y, radius, 0, 2 * Math.PI);
  context.strokeStyle = pens.coast.line;
  context.lineWidth = pens.coast.width;
  context.stroke();
  drawLines(context, routes, view, pens.route);

  const { width: size } = pens.stop;
  context.fillStyle = pens.stop.fill;
  for (const { x, y, depth } of stops.map(projection))
    if (depth >= 0) context.fillRect(x - size / 2, y - size / 2, size, size);
}
