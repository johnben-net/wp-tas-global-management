// The structure of the code agrees with section 6 of the rules, and each check finds its error.
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Files } from '../src/model/types.ts';
import { checkCode } from '../tools/code-checks.ts';
import { addRow, edit } from './sample.ts';

const PATTERNS = ['{src,tables,themes,schemas}/**/*.*', '{tools,tests}/*.ts', 'vite.config.ts'];
const CODE: Files = new Map(
  globSync(PATTERNS)
    .filter((path) => /\.(tsx?|css|json)$/.test(path))
    .map((path) => [path, readFileSync(path, 'utf8')]),
);

const messagesOf = (files: Files) =>
  checkCode(files).map(({ path, message }) => `${path}: ${message}`);

/** Adds text at the end of a file, or makes a new file. */
const write = (path: string, text: string) => (files: Files) =>
  new Map(files).set(path, `${files.get(path) ?? ''}\n${text}\n`);
const remove = (path: string) => (files: Files) =>
  new Map([...files].filter(([other]) => other !== path));
const removeRow = (path: string, id: string) => (files: Files) =>
  edit(files, path, (table) => {
    table.rows = table.rows.filter((row: { id: string }) => row.id !== id);
  });

/** The other tests compare their messages with these. Thus, one problem in the code does not stop them. */
const MESSAGES = messagesOf(CODE);
const newMessages = (files: Files) =>
  messagesOf(files).filter((message) => !MESSAGES.includes(message));

test('the structure of the code agrees with the rules', () => {
  assert.deepEqual(MESSAGES, []);
});

const { theme: THEME } = JSON.parse(readFileSync('themes/selected.json', 'utf8'));
const PAGE = 'src/view/pages/airlines.tsx';
const PART = 'src/view/parts/panel.tsx';
const STYLE = 'src/view/parts/panel.module.css';

const ERRORS: readonly [string, (files: Files) => Files, RegExp][] = [
  [
    'the model reads a view',
    write('src/model/time.ts', "import { useLabel } from '../view/labels.ts';"),
    /time\.ts: This module must not read src\/view\/labels\.ts/,
  ],
  [
    'a page reads a different page',
    write(PAGE, "import { Page as Other } from './airline.tsx';"),
    /airlines\.tsx: This module must not read src\/view\/pages\/airline\.tsx/,
  ],
  [
    'a page reads a panel of a different page',
    write(PAGE, "import { Hubs } from './airline/hubs.tsx';"),
    /airlines\.tsx: This module must not read .*hubs\.tsx/,
  ],
  [
    'a part reads the register',
    write(PART, "import { useDashboard } from '../dashboard.ts';"),
    /panel\.tsx: This module must not read src\/view\/dashboard\.ts/,
  ],
  [
    'a part uses a function of the model',
    write(PART, "import { divide } from '../../model/numbers.ts';"),
    /panel\.tsx: This module must not read src\/model\/numbers\.ts/,
  ],
  [
    'a view reads a theme',
    write(PAGE, "import { namesOf } from '../../theme/theme.ts';"),
    /airlines\.tsx: This module must not read src\/theme\/theme\.ts/,
  ],
  [
    'the model exports an item of a view',
    write('src/model/time.ts', "export { useLabel } from '../view/labels.ts';"),
    /time\.ts: This module must not read src\/view\/labels\.ts/,
  ],
  [
    'a page gets a different page later',
    write(PAGE, "const other = import('./airline.tsx');"),
    /airlines\.tsx: This module must not read src\/view\/pages\/airline\.tsx/,
  ],
  [
    'a page finds all pages',
    write(PAGE, "const all = import.meta.glob<Other>('./*.tsx', { eager: true });"),
    /airlines\.tsx: This module must not read src\/view\/pages\/\*\.tsx/,
  ],
  [
    'the model uses the time',
    write('src/model/time.ts', 'const now = new Date();'),
    /time\.ts: The model must get this as a parameter: new Date\(\)/,
  ],
  [
    'the model uses React',
    write('src/model/time.ts', "import { useState } from 'react';"),
    /time\.ts: This module must not use the library "react"/,
  ],
  [
    'a library has no approval',
    write(PART, "import chart from 'charts/line';"),
    /must not use the library "charts"/,
  ],
  [
    'a module is not in a layer',
    write('src/other/new.ts', 'export const value = 1;'),
    /new\.ts: This module is not in a layer/,
  ],
  [
    'the code has the identifier of a status',
    write('src/model/status.ts', "const id = 'removed';"),
    /status\.ts: The code contains the identifier "removed" of tables\/statuses\.json/,
  ],
  [
    'the code compares an identifier that is also a different word',
    write('src/model/status.ts', "const isFleet = areaId === 'fleet';"),
    /status\.ts: The code contains the identifier "fleet"/,
  ],
  [
    'the code has an identifier after a text with the start of a comment',
    write('src/view/app.tsx', "const id = 'removed';"),
    /app\.tsx: The code contains the identifier "removed"/,
  ],
  [
    'a label is missing',
    removeRow('tables/labels.json', 'profile'),
    /There is no row "profile" in tables\/labels\.json/,
  ],
  [
    'a label is not in use',
    (files) => edit(files, 'tables/labels.json', ({ rows }) => rows.push({ id: 'oldText' })),
    /The label "oldText" is not in use/,
  ],
  [
    'a page has no module',
    remove('src/view/pages/airline.tsx'),
    /The page "airline" has no module/,
  ],
  [
    'a page has no row',
    removeRow('tables/pages.json', 'airline'),
    /airline\.tsx: This page has no row in the page table/,
  ],
  [
    'a page does not export its function',
    (files) => new Map(files).set(PAGE, 'export function Airlines() {}'),
    /airlines\.tsx: This page must export the function "Page"/,
  ],
  ['a style is missing', write(PART, 'const a = css.other;'), /There is no style "other"/],
  [
    'a style is not in use',
    write(STYLE, '.old { color: var(--color-text); }'),
    /The style "old" is not in use/,
  ],
  [
    'a theme does not give a name',
    write(STYLE, '.panel { color: var(--color-danger); }'),
    /The theme does not give "--color-danger"/,
  ],
  [
    'no style uses a name of the theme',
    (files) =>
      edit(files, `themes/${THEME}/theme.json`, ({ values }) => {
        values.color.old = '#ffffff';
      }),
    /No style uses "--color-old"/,
  ],
  [
    'the selected theme is missing',
    (files) =>
      edit(files, 'themes/selected.json', (selected) => {
        selected.theme = 'missing';
      }),
    /missing\/theme\.json: This theme is missing/,
  ],
  [
    'no module uses a module',
    write('src/view/parts/old.tsx', 'export const Old = 1;'),
    /old\.tsx: No module uses this module/,
  ],
  [
    'no module uses an exported item',
    write(PART, 'export function Old() {}'),
    /No module uses the exported item "Old"/,
  ],
];

/** These declarations must use a name of the theme. */
const STYLES: readonly (readonly [cause: string, declaration: string])[] = [
  ['color', 'color: #ff0000'],
  ['color', 'color: red'],
  ['color', 'color: tomato'],
  ['color', 'border: var(--size-line) solid red'],
  ['color', 'background: linear-gradient(red, navy)'],
  ['color', 'background: rgb(0 0 0)'],
  ['color', 'fill: white'],
  ['dimension', 'width: 12px'],
  ['dimension', 'width: 37%'],
  ['dimension', 'height: 20dvh'],
  ['dimension', 'width: calc(var(--unit) * 12)'],
  ['dimension', 'opacity: 0.5'],
  ['dimension', 'transition: all 200ms'],
  ['dimension', 'border-width: 2px'],
  ['font', 'font: bold 1em Arial'],
  ['font', 'font-weight: 700'],
  ['font', 'text-transform: uppercase'],
  ['text', 'content: "▶"'],
  ['text', 'content: "Fleet size"'],
];
for (const [cause, declaration] of STYLES)
  test(`finds a ${cause} in a style: ${declaration}`, () => {
    const messages = newMessages(write(STYLE, `.panel { ${declaration}; }`)(CODE));
    assert.deepEqual(messages, [`${STYLE}: This ${cause} is not in a theme: ${declaration};`]);
  });

/** These parts of a view must use the theme or the label table. */
const VIEWS: readonly (readonly [code: string, message: RegExp])[] = [
  ['const a = <b style={{ width: 1 }} />;', /This style is not in a theme/],
  ['const a = { width } as CSSProperties;', /This style is not in a theme/],
  ['const a = <path stroke="red" />;', /This style is not in a theme/],
  ["const a = '#00ff00';", /This color is not in a theme/],
  ["const a = '12px';", /This dimension is not in a theme/],
  ['const a = <Panel title="Fleet size" />;', /not in the label table: Fleet size/],
  ["const a = <Panel title={'routes'} />;", /not in the label table: routes/],
  ["const a = { id: 'a', label: 'Routes' };", /not in the label table: Routes/],
  ['const a = `The fleet has $' + '{number} aircraft`;', /label table: The fleet has/],
];
for (const [code, message] of VIEWS)
  test(`finds the error in a view: ${code}`, () => {
    assert.match(newMessages(write(PART, code)(CODE)).join('\n'), message);
  });

/** The owner can write these units. The checks must accept them. */
const CORRECT: readonly (readonly [name: string, files: Readonly<Record<string, string>>])[] = [
  [
    'a module that 2 panels of one page use',
    {
      'src/view/pages/airline/letters.ts': 'export const LETTERS = 1;',
      'src/view/pages/airline/areas.tsx': "import { LETTERS } from './letters.ts';",
    },
  ],
  [
    'a part in a folder that uses a different part',
    {
      'src/view/parts/map/globe.tsx':
        "import { Key } from '../key.tsx';\nexport const Globe = Key;",
      [PAGE]: "import { Globe } from '../parts/map/globe.tsx';",
    },
  ],
  [
    'a model module in a folder',
    {
      'src/model/map/points.ts':
        "import { divide } from '../numbers.ts';\nexport const POINTS = divide;",
      [PAGE]: "import { POINTS } from '../../model/map/points.ts';",
    },
  ],
  [
    'a part with only calculated values and names in its style',
    {
      [PART]: "const a = { '--value': value, '--full': 1 / end } as CSSProperties;",
      [STYLE]: '.panel { width: calc(var(--value) * 100%); margin: 0 auto; flex: 2; }',
    },
  ],
];
for (const [name, units] of CORRECT)
  test(`accepts ${name}`, () => {
    const files = Object.entries(units).reduce((all, [path, text]) => write(path, text)(all), CODE);
    assert.deepEqual(newMessages(files), []);
  });

test('a new row can have an identifier that the code uses as a different word', () => {
  for (const id of ['profile', 'rating', 'name']) {
    const files = addRow(CODE, 'tables/areas.json', id, {});
    assert.deepEqual(newMessages(files), [], id);
  }
});

for (const [name, change, message] of ERRORS)
  test(`finds the error if ${name}`, () => {
    assert.match(newMessages(change(CODE)).join('\n'), message);
  });

test('a different theme gives all the names that the styles use', () => {
  const plain = readFileSync('tests/themes/plain/theme.json', 'utf8');
  const files = edit(CODE, 'themes/selected.json', (selected) => {
    selected.theme = 'plain';
  });
  assert.deepEqual(newMessages(new Map(files).set('themes/plain/theme.json', plain)), []);
});
