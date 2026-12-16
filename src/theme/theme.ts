// Changes a theme file to the names that the styles use. This is the only module that knows the structure of a theme.

type Names<T> = Readonly<Record<string, T>>;

interface Values {
  readonly unit: number;
  /** The side of the square that contains the path of each level symbol. */
  readonly symbolSquare: number;
  readonly color: Names<string>;
  readonly congestion: Names<{ readonly color: string; readonly symbol: string }>;
  readonly map: Names<string>;
  readonly globe: Names<number>;
  readonly type: Names<{
    readonly fonts: readonly string[];
    readonly weight: number;
    readonly size: number;
    readonly line: number;
    readonly letters: string;
  }>;
  readonly space: Names<number>;
  readonly grid: Names<number>;
  readonly size: Names<number>;
  readonly line: Names<string>;
  readonly column: Names<number>;
  readonly symbol: Names<string>;
}

export interface Theme {
  readonly label: string;
  readonly colorScheme: string;
  readonly fonts: readonly { readonly name: string; readonly file: string }[];
  readonly usesFullPixels: boolean;
  readonly widths: Names<number>;
  readonly values: Values;
  readonly onTelephone: Part<Values>;
  readonly withHighContrast: Part<Values>;
}

/** The same groups, but each value is optional. */
type Part<T> = T extends string | number | boolean | readonly unknown[]
  ? T
  : { readonly [Name in keyof T]?: Part<T[Name]> };

/** If a theme file has a basis, it gives only the values that are different from that theme. */
export type ThemeFile = Part<Theme> & { readonly basis?: string };

const isGroup = (value: unknown): value is Names<unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function changeGroup(previous: unknown, changes: unknown): unknown {
  if (!isGroup(previous) || !isGroup(changes)) return changes;
  const parts = Object.entries(changes).map(([name, part]) => [
    name,
    changeGroup(previous[name], part),
  ]);
  return { ...previous, ...Object.fromEntries(parts) };
}

/** Changes some values in all groups. The other values stay. */
const change = <T>(previous: T, changes: NoInfer<Part<T>>) => changeGroup(previous, changes) as T;

/** Reads a theme with its basis. There is no result if a file is missing. */
export function themeOf(
  id: string,
  readFile: (id: string) => ThemeFile | undefined,
): Theme | undefined {
  const file = readFile(id);
  if (file?.basis === undefined) return file as Theme | undefined;
  const { basis, ...changes } = file;
  const previous = themeOf(basis, readFile);
  if (previous === undefined) return undefined;
  const fonts = [...previous.fonts, ...(changes.fonts ?? [])];
  return { ...change(previous, changes), fonts };
}

export interface Screen {
  readonly width: number;
  /** The number of pixels of the device for each pixel of the style. */
  readonly pixels: number;
  readonly highContrast: boolean;
}

/** The types of screen that are sufficiently wide, for example "tablet laptop". A style selects one of them. */
export function typesOfScreen({ widths }: Theme, { width }: Screen): string {
  return Object.keys(widths)
    .filter((name) => width <= (widths[name] ?? 0))
    .join(' ');
}

function valuesFor(theme: Theme, screen: Screen): Values {
  const isTelephone = screen.width <= (theme.widths.telephone ?? 0);
  const values = isTelephone ? change(theme.values, theme.onTelephone) : theme.values;
  return screen.highContrast ? change(values, theme.withHighContrast) : values;
}

const wordsOf = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
const inUnits = (value: number) => `calc(var(--unit) * ${value})`;
/** A color, or the name of a color in the group "color". */
const colorOf = (value: string) =>
  value.startsWith('#') ? value : `var(--color-${wordsOf(value)})`;
const fontList = (fonts: readonly string[]) =>
  fonts.map((name) => (name.includes(' ') ? `"${name}"` : name)).join(', ');

/** A symbol is a mask, because the style then gives its color. */
function maskOf(path: string, { symbolSquare: square, size, line }: Values): string {
  const box = [-square / 2, -square / 2, square, square].join(' ');
  const image = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}"><path d="${path}" fill="none" stroke="black" stroke-width="${size.line}" stroke-linejoin="${line.join}"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(image)}")`;
}

/** All the names that the styles can use, with their values for this screen. */
export function namesOf(theme: Theme, screen: Screen): Map<string, string> {
  const values = valuesFor(theme, screen);
  const {
    unit,
    symbolSquare,
    color,
    congestion,
    map,
    globe,
    type,
    space,
    grid,
    size,
    line,
    column,
    symbol,
  } = values;
  const { pixels } = screen;
  const unitOnScreen = theme.usesFullPixels
    ? Math.max(1, Math.round(unit * pixels)) / pixels
    : unit;
  const names = new Map([
    ['unit', `${unitOnScreen}px`],
    ['symbol-square', String(symbolSquare)],
  ]);
  const add = <T>(group: string, values: Names<T>, textOf: (value: T) => string) => {
    for (const [name, value] of Object.entries(values))
      names.set(`${group}-${wordsOf(name)}`, textOf(value));
  };
  add('color', color, (value) => value);
  add('map', map, colorOf);
  add('globe', globe, String);
  add('space', space, inUnits);
  add('grid', grid, String);
  add('size', size, inUnits);
  add('line', line, (value) => value);
  add('column', column, (value) => `${value}ch`);
  add('symbol', symbol, (value) => `"${value}"`);
  add(
    'type',
    type,
    (part) => `${part.weight} ${inUnits(part.size)}/${inUnits(part.line)} ${fontList(part.fonts)}`,
  );
  for (const [name, part] of Object.entries(type))
    names.set(`type-${wordsOf(name)}-letters`, part.letters);
  for (const [name, part] of Object.entries(congestion)) {
    names.set(`congestion-${wordsOf(name)}`, colorOf(part.color));
    // A style uses the mask. A globe draws the path, because a canvas cannot use a mask.
    names.set(`congestion-${wordsOf(name)}-path`, `"${part.symbol}"`);
    names.set(`congestion-${wordsOf(name)}-symbol`, maskOf(part.symbol, values));
  }
  return new Map([...names].map(([name, value]) => [`--${name}`, value]));
}
