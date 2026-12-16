// Reads the appearance of the globe from its style file. Thus, the theme also applies to a canvas.
import type { GlobeSettings } from './settings.ts';

/** Each name is also a style in `globe.module.css`. The levels of the congestion have their shared styles. */
export const PENS = [
  'sea',
  'land',
  'coast',
  'border',
  'grid',
  'route',
  'stop',
  'low',
  'moderate',
  'high',
  'notGiven',
  'weak',
  'symbol',
  'name',
  'selectedName',
  'touch',
] as const;

export type PenName = (typeof PENS)[number];

export interface Pen {
  readonly line: string;
  readonly fill: string;
  readonly width: number;
  readonly join: CanvasLineJoin;
  /** The parts of a line with spaces, or other distances. The style file gives their function. */
  readonly distances: readonly number[];
  /** Empty if the pen is not for a symbol. */
  readonly path: Path2D | null;
  readonly font: string;
  readonly lineHeight: number;
}

export type Pens = Readonly<Record<PenName, Pen>>;

/** The canvas, its dimensions, and the pens for it. */
export interface Surface {
  readonly context: CanvasRenderingContext2D;
  readonly width: number;
  readonly height: number;
  /** The number of pixels of the device for each pixel of the style. */
  readonly pixels: number;
  readonly pens: Pens;
  readonly settings: GlobeSettings;
}

function readPen(element: Element): Pen {
  const style = getComputedStyle(element);
  const path = style.getPropertyValue('--path').replaceAll('"', '').trim();
  return {
    line: style.stroke,
    fill: style.fill,
    width: Number.parseFloat(style.strokeWidth),
    join: style.strokeLinejoin as CanvasLineJoin,
    distances: (style.strokeDasharray.match(/[\d.]+/g) ?? []).map(Number),
    path: path === '' ? null : new Path2D(path),
    font: `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`,
    lineHeight: Number.parseFloat(style.lineHeight),
  };
}

/** The element contains one element for each pen, in the sequence of `PENS`. */
export function readPens(element: Element): Pens {
  const pens = [...element.children].map((child, index) => [PENS[index], readPen(child)]);
  return Object.fromEntries(pens);
}
