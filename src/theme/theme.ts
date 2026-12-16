// Changes a theme file to the names that the styles use. This is the only module that knows the structure of a theme.

type Names<T> = Readonly<Record<string, T>>;

interface Values {
  readonly unit: number;
  readonly color: Names<string>;
  readonly congestion: Names<{ readonly color: string; readonly symbol: string }>;
  readonly map: Names<string>;
  readonly type: Names<{
    readonly fonts: readonly string[];
    readonly size: number;
    readonly line: number;
    readonly letters: string;
  }>;
  readonly space: Names<number>;
  readonly size: Names<number>;
  readonly column: Names<number>;
  readonly symbol: Names<string>;
}

type Changes = { readonly [Group in keyof Values]?: Partial<Values[Group]> };

export interface Theme {
  readonly label: string;
  readonly colorScheme: string;
  readonly fonts: readonly { readonly name: string; readonly file: string }[];
  readonly usesFullPixels: boolean;
  readonly widths: Names<number>;
  readonly values: Values;
  readonly onTelephone: Changes;
  readonly withHighContrast: Changes;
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

function change(values: Values, changes: Changes): Values {
  const groups = Object.entries(changes).map(([group, part]) => {
    const previous = values[group as keyof Values];
    return [group, typeof part === 'object' ? { ...(previous as object), ...part } : part];
  });
  return { ...values, ...Object.fromEntries(groups) };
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
function maskOf(path: string, line: number): string {
  const image = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 12 12"><path d="${path}" fill="none" stroke="#000" stroke-width="${line}" stroke-linejoin="round"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(image)}")`;
}

/** All the names that the styles can use, with their values for this screen. */
export function namesOf(theme: Theme, screen: Screen): Map<string, string> {
  const values = valuesFor(theme, screen);
  const { unit, color, congestion, map, type, space, size, column, symbol } = values;
  const { pixels } = screen;
  const unitOnScreen = theme.usesFullPixels
    ? Math.max(1, Math.round(unit * pixels)) / pixels
    : unit;
  const names = new Map([['unit', `${unitOnScreen}px`]]);
  const add = <T>(group: string, values: Names<T>, textOf: (value: T) => string) => {
    for (const [name, value] of Object.entries(values))
      names.set(`${group}-${wordsOf(name)}`, textOf(value));
  };
  add('color', color, (value) => value);
  add('map', map, colorOf);
  add('space', space, inUnits);
  add('size', size, inUnits);
  add('column', column, (value) => `${value}ch`);
  add('symbol', symbol, (value) => `"${value}"`);
  add(
    'type',
    type,
    (part) => `400 ${inUnits(part.size)}/${inUnits(part.line)} ${fontList(part.fonts)}`,
  );
  for (const [name, part] of Object.entries(type))
    names.set(`type-${wordsOf(name)}-letters`, part.letters);
  for (const [name, part] of Object.entries(congestion)) {
    names.set(`congestion-${wordsOf(name)}`, colorOf(part.color));
    // A style uses the mask. A globe draws the path, because a canvas cannot use a mask.
    names.set(`congestion-${wordsOf(name)}-path`, `"${part.symbol}"`);
    names.set(`congestion-${wordsOf(name)}-symbol`, maskOf(part.symbol, size.line ?? 1));
  }
  return new Map([...names].map(([name, value]) => [`--${name}`, value]));
}
