// Each theme is complete, and a person can read its text.
import assert from 'node:assert/strict';
import { existsSync, globSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, matchesGlob } from 'node:path';
import { test } from 'node:test';
import { makeSchemaChecker } from '../src/model/schema.ts';
import { namesOf, type Theme, type ThemeFile, themeOf, typesOfScreen } from '../src/theme/theme.ts';

const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const SCHEMA = read('schemas/theme.schema.json');
const COMMON = read('schemas/common.schema.json').$defs;
const checker = makeSchemaChecker(
  [SCHEMA],
  (_, values = {}) => Object.values(values).join(' '),
  () => undefined,
);
const DESKTOP = { width: 1280, pixels: 1, highContrast: false };
const TELEPHONE = { width: 390, pixels: 3, highContrast: false };

/** The names that show text. The other names are for lines and for the background. */
const TEXT = ['text', 'title', 'input', 'item', 'correct', 'usual', 'caution', 'problem', 'new'];

/** The contrast between 2 colors, as in the Web Content Accessibility Guidelines. */
function contrast(first: string, second: string): number {
  const light = (color: string) => {
    const [red = 0, green = 0, blue = 0] = [1, 3, 5]
      .map((index) => Number.parseInt(color.slice(index, index + 2), 16) / 255)
      .map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4));
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue + 0.05;
  };
  const [low = 1, high = 1] = [light(first), light(second)].sort((a, b) => a - b);
  return high / low;
}

for (const path of [...globSync('themes/*/theme.json'), ...globSync('tests/themes/*/theme.json')]) {
  const folder = basename(dirname(path));
  const theme = themeOf(folder, (id) => read(path.replace(folder, id)));
  assert.ok(theme);
  const { color, congestion, map } = theme.values;

  test(`${path} gives all values in the correct format`, () => {
    assert.deepEqual(checker.check('theme', theme), []);
    const names = [...Object.values(congestion).map((level) => level.color), ...Object.values(map)];
    for (const name of names) assert.ok(name.startsWith('#') || name in color, name);
  });

  test(`${path} has all its fonts and no other fonts`, () => {
    const files = readdirSync(dirname(path)).filter((name) => /\.woff2?$/.test(name));
    const fonts = theme.fonts.map(({ file }) => file);
    for (const file of fonts) assert.ok(existsSync(`themes/${file}`), file);
    assert.deepEqual(
      files.filter((name) => !fonts.includes(`${folder}/${name}`)),
      [],
    );
  });

  test(`a person can read the text of ${path}`, () => {
    const background = color.background ?? '';
    for (const name of [...TEXT, 'selectedItem'])
      assert.ok(contrast(color[name] ?? '', background) >= 4.5, name);
  });

  test(`${path} has a different symbol for each level of the congestion`, () => {
    const symbols = Object.values(congestion).map(({ symbol }) => symbol);
    assert.equal(new Set(symbols).size, symbols.length);
  });
}

// This theme is only for the tests. Thus, a change to a real theme does not change these values.
const SAMPLE = 'tests/themes/plain/theme.json';

test('the check finds a theme with a value that is missing or not correct', () => {
  const theme = read(SAMPLE);
  delete theme.values.color.caution;
  theme.values.size.key = '24px';
  assert.deepEqual(checker.check('theme', theme).sort(), [
    "values/color must have required property 'caution'",
    'values/size/key must be number',
  ]);
});

test('a row can select only the names that a theme gives', () => {
  const { color, congestion } = SCHEMA.properties.values.properties;
  for (const name of COMMON.function.enum) assert.ok(color.required.includes(name), name);
  assert.deepEqual([...COMMON.congestion.enum, 'notGiven'], congestion.required);
});

test('a theme changes its values for a telephone and for more contrast', () => {
  const data = read(SAMPLE);
  data.values.size.key = 30;
  data.values.color.line = '#cccccc';
  const theme: Theme = {
    ...data,
    widths: { telephone: 700, tablet: 1000, laptop: 1200 },
    onTelephone: { size: { key: 44 } },
    withHighContrast: { color: { line: '#000000' } },
  };
  assert.equal(typesOfScreen(theme, DESKTOP), '');
  assert.equal(typesOfScreen(theme, { ...DESKTOP, width: 1000 }), 'tablet laptop');
  assert.equal(typesOfScreen(theme, TELEPHONE), 'telephone tablet laptop');
  assert.equal(namesOf(theme, DESKTOP).get('--size-key'), 'calc(var(--unit) * 30)');
  assert.equal(namesOf(theme, TELEPHONE).get('--size-key'), 'calc(var(--unit) * 44)');
  assert.equal(namesOf(theme, DESKTOP).get('--color-line'), '#cccccc');
  const highContrast = namesOf(theme, { ...DESKTOP, highContrast: true });
  assert.equal(highContrast.get('--color-line'), '#000000');
  assert.equal(highContrast.get('--color-text'), theme.values.color.text);
});

test('the unit of a font with dots is a full number of pixels', () => {
  const theme: Theme = { ...read(SAMPLE), usesFullPixels: true };
  for (const pixels of [1, 1.25, 1.5, 2, 2.625, 3]) {
    for (const width of [390, 1280]) {
      const unit = namesOf(theme, { width, pixels, highContrast: false }).get('--unit') ?? '';
      const onDevice = Number.parseFloat(unit) * pixels;
      assert.ok(Math.abs(onDevice - Math.round(onDevice)) < 0.001 && onDevice >= 1, unit);
    }
  }
});

test('the start module finds each type of font file that a theme can have', () => {
  const [, fonts = ''] =
    /glob<string>\('\.\.\/([^']+)'/.exec(readFileSync('src/main.tsx', 'utf8')) ?? [];
  const pattern = new RegExp(SCHEMA.properties.fonts.items.properties.file.pattern);
  for (const type of ['woff', 'woff2', 'ttf', 'otf'])
    assert.equal(matchesGlob(`themes/a/a.${type}`, fonts), pattern.test(`a/a.${type}`), type);
});

test('a theme with a basis gives only the values that are different', () => {
  const basis: Theme = { ...read(SAMPLE), fonts: [{ name: 'A', file: 'plain/a.woff' }] };
  const files: Readonly<Record<string, ThemeFile>> = {
    plain: basis,
    blue: {
      basis: 'plain',
      label: 'Blue',
      fonts: [{ name: 'B', file: 'blue/b.woff' }],
      values: { color: { title: '#0000aa' }, type: { title: { size: 40 } } },
    },
    lost: { basis: 'missing', label: 'Lost' },
  };
  const theme = themeOf('blue', (id) => files[id]);
  assert.ok(theme);
  assert.deepEqual(checker.check('theme', theme), []);
  assert.deepEqual(theme, {
    ...basis,
    label: 'Blue',
    fonts: [...basis.fonts, { name: 'B', file: 'blue/b.woff' }],
    values: {
      ...basis.values,
      color: { ...basis.values.color, title: '#0000aa' },
      type: { ...basis.values.type, title: { ...basis.values.type.title, size: 40 } },
    },
  });
  assert.equal(
    themeOf('lost', (id) => files[id]),
    undefined,
  );
});
