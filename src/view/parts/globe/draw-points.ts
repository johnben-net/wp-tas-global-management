// Draws the symbols of the airports and their names. Finds the symbol at a location on the screen.
import type { GlobePoint } from '../../../model/globe-data.ts';
import type { Pens, Surface } from './pens.ts';
import { projectionOf, type Vector, type View } from './sphere.ts';

export interface PointOnGlobe extends GlobePoint {
  readonly vector: Vector;
}

export interface VisiblePoint {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  /** The distance from the center of the symbol to its edge */
  readonly radius: number;
}

interface PointStyle {
  readonly importantIds: readonly string[] | null;
  readonly selectedId: string | null;
  readonly showsNames: boolean;
}

interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** A symbol in the theme is in a square from -6 to 6. */
const SYMBOL_SIZE = 12;

const isInside = (box: Box, area: Box) =>
  box.left >= area.left &&
  box.right <= area.right &&
  box.top >= area.top &&
  box.bottom <= area.bottom;

const hasSpace = (box: Box, others: readonly Box[]) =>
  others.every(
    (other) =>
      box.left >= other.right ||
      box.right <= other.left ||
      box.top >= other.bottom ||
      box.bottom <= other.top,
  );

const boxOf = ({ x, y, radius }: VisiblePoint): Box => ({
  left: x - radius,
  top: y - radius,
  right: x + radius,
  bottom: y + radius,
});

/** A font with dots is sharp only if its location is a full number of pixels. */
const toPixel = (value: number, pixels: number) => Math.round(value * pixels) / pixels;

export function drawPoints(
  { context, width, height, pixels, pens }: Surface,
  view: View,
  points: readonly PointOnGlobe[],
  { importantIds, selectedId, showsNames }: PointStyle,
): readonly VisiblePoint[] {
  const projection = projectionOf(view);
  const [smallest = 0, largest = 0] = pens.symbol.distances;
  const isImportant = ({ id }: PointOnGlobe) => importantIds?.includes(id) ?? true;
  // The important points and the small symbols are above the others.
  const visible = points
    .toSorted((a, b) => Number(isImportant(a)) - Number(isImportant(b)) || b.scale - a.scale)
    .flatMap((point) => {
      const { x, y, depth } = projection(point.vector);
      const radius = (smallest + (largest - smallest) * point.scale) / 2;
      return depth > 0 ? [{ point, id: point.id, x, y, radius }] : [];
    });

  for (const { point, x, y, radius } of visible) {
    const pen = pens[point.level ?? 'notGiven'];
    if (pen.path === null) continue;
    const scale = (2 * radius) / SYMBOL_SIZE;
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    context.fillStyle = pen.fill;
    context.fill(pen.path);
    context.lineWidth = pen.width / scale;
    context.strokeStyle = isImportant(point) ? pen.line : pens.weak.line;
    context.stroke(pen.path);
    context.restore();
  }

  const withNames = visible
    .filter(({ point, id }) => id === selectedId || (showsNames && isImportant(point)))
    .sort(
      (a, b) => Number(b.id === selectedId) - Number(a.id === selectedId) || b.radius - a.radius,
    );
  const area = { left: 0, top: 0, right: width, bottom: height };
  const boxes = visible.filter(({ point }) => isImportant(point)).map(boxOf);
  context.textAlign = 'left';
  context.textBaseline = 'alphabetic';
  for (const { id, x, y, radius } of withNames) {
    const pen = id === selectedId ? pens.selectedName : pens.name;
    const [space = 0] = pen.distances;
    context.font = pen.font;
    const text = context.measureText(id);
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = text;
    const [wide, high] = [text.width + 2 * space, pen.lineHeight];
    const locations: readonly (readonly [left: number, top: number])[] = [
      [x + radius + space, y - high / 2],
      [x - radius - space - wide, y - high / 2],
      [x - wide / 2, y - radius - space - high],
      [x - wide / 2, y + radius + space],
    ];
    const box = locations
      .map(([left, top]) => [toPixel(left, pixels), toPixel(top, pixels)] as const)
      .map(([left, top]) => ({ left, top, right: left + wide, bottom: top + high }))
      .filter((location) => isInside(location, area))
      .find((location) => id === selectedId || hasSpace(location, boxes));
    if (box === undefined) continue;
    boxes.push(box);
    context.fillStyle = pen.line;
    context.fillRect(box.left, box.top, wide, high);
    context.fillStyle = pen.fill;
    context.fillText(
      id,
      box.left + toPixel(space, pixels),
      toPixel(box.top + (high - up - down) / 2 + up, pixels),
    );
  }
  return visible;
}

/** The nearest symbol. A person can also touch the space around it. */
export function pointAt(
  points: readonly VisiblePoint[],
  { touch }: Pens,
  { x, y }: { readonly x: number; readonly y: number },
): string | null {
  const distanceTo = (point: VisiblePoint) => Math.hypot(point.x - x, point.y - y);
  const [nearest] = points
    .filter((point) => distanceTo(point) <= Math.max(point.radius, touch.width / 2))
    .sort((a, b) => distanceTo(a) - distanceTo(b));
  return nearest?.id ?? null;
}
