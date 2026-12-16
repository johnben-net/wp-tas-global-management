// The structure of the code agrees with section 6 of the rules, and each check finds its error.
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { USES } from '../src/model/submissions.ts';
import type { Files } from '../src/model/types.ts';
import { checkCode } from '../tools/code-checks.ts';
import { addRow, edit } from './sample.ts';

const PATTERNS = [
  '{src,tables,themes,schemas}/**/*.*',
  '{tools,tests}/*.ts',
  'vite.config.ts',
  'index.html',
];
const CODE: Files = new Map(
  globSync(PATTERNS)
    .filter((path) => /\.(tsx?|css|json|html)$/.test(path))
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
const TYPES = 'src/model/types.ts';
const ASSEMBLY = 'src/view/assemblies/sources.tsx';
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
    removeRow('tables/labels.json', 'findAirline'),
    /There is no row "findAirline" in tables\/labels\.json/,
  ],
  [
    'a label is not in use',
    (files) => edit(files, 'tables/labels.json', ({ rows }) => rows.push({ id: 'oldText' })),
    /The row "oldText" is not in use/,
  ],
  [
    'a page has no module',
    remove('src/view/pages/airline.tsx'),
    /pages\.json: The row "airline" has no module/,
  ],
  [
    'a panel has no module',
    (files) => addRow(files, 'tables/panels.json', 'newPanel', {}),
    /panels\.json: The row "newPanel" has no module/,
  ],
  [
    'a panel has no row',
    removeRow('tables/panels.json', 'fleet'),
    /airline\/fleet\.tsx: This module has no row in tables\/panels\.json/,
  ],
  [
    'a list has a column that its page does not know',
    (files) =>
      edit(files, 'tables/lists.json', ({ rows }) => rows[0].columns.push({ id: 'slogan' })),
    /lists\.json: src\/view\/pages\/airlines\.tsx has no value "slogan" for the row "airlines"/,
  ],
  [
    'a group of facts has a value that its page does not know',
    (files) =>
      edit(files, 'tables/facts.json', ({ rows }) => rows[0].values.push({ id: 'slogan' })),
    /facts\.json: src\/view\/pages\/airline\/rating\.tsx has no value "slogan" for the row "rating"/,
  ],
  [
    'no page shows a list',
    (files) => addRow(files, 'tables/lists.json', 'oldList', { columns: [] }),
    /lists\.json: No page shows the row "oldList"/,
  ],
  [
    'a page shows a list that has no row',
    removeRow('tables/lists.json', 'players'),
    /types\.ts: There is no row "players" in tables\/lists\.json/,
  ],
  [
    'an assembly reads a page',
    write(ASSEMBLY, "import { Page } from '../pages/airlines.tsx';"),
    /sources\.tsx: This module must not read src\/view\/pages\/airlines\.tsx/,
  ],
  [
    'a part reads an assembly',
    write(PART, "import { Sources } from '../assemblies/sources.tsx';"),
    /panel\.tsx: This module must not read src\/view\/assemblies\/sources\.tsx/,
  ],
  [
    'no part uses a shared style',
    write('src/view/styles/text.module.css', '.old { color: var(--color-text); }'),
    /text\.module\.css: The style "old" is not in use/,
  ],
  [
    'a part uses a shared style that is missing',
    write('src/view/parts/title.tsx', 'const a = type.other;'),
    /title\.tsx: There is no style "other" in src\/view\/styles\/text\.module\.css/,
  ],
  [
    'a page has no row',
    removeRow('tables/pages.json', 'airline'),
    /airline\.tsx: This module has no row in tables\/pages\.json/,
  ],
  [
    'a page does not export its function',
    (files) => new Map(files).set(PAGE, 'export function Airlines() {}'),
    /airlines\.tsx: This module must export the function "Page"/,
  ],
  [
    'a panel selects the previous page',
    write('src/view/pages/map/airport-details.tsx', 'const a = <Back to={{ label, address }} />;'),
    /airport-details\.tsx: Only the frame can select the previous page/,
  ],
  [
    'a page selects the previous page',
    write(PAGE, 'const a = <Title back={list}>{title}</Title>;'),
    /airlines\.tsx: Only the frame can select the previous page/,
  ],
  [
    'a page has its own key to go back',
    write(PAGE, 'const a = <Key address={address} isBack />;'),
    /airlines\.tsx: Only the frame can select the previous page/,
  ],
  [
    'a page writes an address',
    write(PAGE, "import { writeAddress } from '../address.ts';"),
    /airlines\.tsx: This module must not read src\/view\/address\.ts/,
  ],
  [
    'the code has the identifier of a page',
    write('src/view/dashboard.ts', "const isMap = pageId === 'map';"),
    /dashboard\.ts: The code contains the identifier "map" of tables\/pages\.json/,
  ],
  [
    'the code has a number',
    write('src/view/parts/globe/camera.ts', 'const zoom = 1.6;'),
    /camera\.ts: This number is not in a table, a theme, or the constants: 1\.6/,
  ],
  [
    'the model has a limit',
    write('src/model/status.ts', 'const isTooMuch = total > 720;'),
    /status\.ts: This number is not in a table, a theme, or the constants: 720/,
  ],
  [
    'the code in a text has a number',
    write('src/view/texts.ts', 'const a = `$' + '{value / 24}`;'),
    /texts\.ts: This number is not in a table, a theme, or the constants: 24/,
  ],
  [
    'a text of the theme has a number',
    write('src/theme/theme.ts', "const weight = '400';"),
    /theme\.ts: This number is not in a table, a theme, or the constants: 400/,
  ],
  [
    'a tool has a number',
    write('tools/runways.ts', 'const LENGTH = 1500;'),
    /runways\.ts: This number is not in a table, a theme, or the constants: 1500/,
  ],
  [
    'the model has a sentence',
    write('src/model/register-checks.ts', "const message = 'The airline is not correct.';"),
    /register-checks\.ts: This text is not in the label table: The airline is not correct/,
  ],
  [
    'a tool has a sentence',
    write('tools/form.ts', "console.log('Airline form');"),
    /form\.ts: This text is not in the label table: Airline form/,
  ],
  [
    'a label of the first page is missing',
    removeRow('tables/labels.json', 'dashboardStarts'),
    /index\.html: There is no row "dashboardStarts" in tables\/labels\.json/,
  ],
  [
    'a cause has no row',
    removeRow('tables/causes.json', 'airportIsFull'),
    /staff-list\.ts: There is no row "airportIsFull" in tables\/causes\.json/,
  ],
  [
    'the code does not find a cause',
    (files) => addRow(files, 'tables/causes.json', 'oldCause', { decisionId: 'changeTier' }),
    /causes\.json: The row "oldCause" is not in use/,
  ],
  [
    'only the type of the causes knows a cause',
    (files) =>
      new Map(addRow(files, 'tables/causes.json', 'oldCause', { decisionId: 'changeTier' })).set(
        TYPES,
        `${files.get(TYPES)}\nexport type StaffCause = 'oldCause' | 'airportIsFull';`,
      ),
    /causes\.json: The row "oldCause" is not in use/,
  ],
  [
    'only the type of the layers knows a layer',
    (files) =>
      new Map(addRow(files, 'tables/layers.json', 'rings', {})).set(
        TYPES,
        files.get(TYPES)?.replace("LayerId = 'borders'", "LayerId = 'rings' | 'borders'") ?? '',
      ),
    /layers\.json: The row "rings" is not in use/,
  ],
  [
    'the code has a value for a limit that is missing',
    write('src/model/status.ts', 'const months = limit?.value ?? 2;'),
    /status\.ts: This number is not in a table, a theme, or the constants: 2/,
  ],
  [
    'a part shows a text if a page gives none',
    write(PART, "const Word = ({ word = 'airlines' }) => <p>{word}</p>;"),
    /panel\.tsx: This text is not in the label table: airlines/,
  ],
  [
    'the code does not use a limit',
    (files) => addRow(files, 'tables/limits.json', 'oldLimit', { value: 3, unit: 'months' }),
    /limits\.json: The row "oldLimit" is not in use/,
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
    /missing\/theme\.json: This theme or its basis is missing/,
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
  ['type of line', 'border: var(--size-line) solid var(--color-line)'],
  ['type of line', 'border-bottom-style: dotted'],
  ['color', 'background: linear-gradient(red, navy)'],
  ['color', 'background: rgb(0 0 0)'],
  ['color', 'fill: white'],
  ['dimension', 'width: 12px'],
  ['dimension', 'width: 37%'],
  ['dimension', 'height: 20dvh'],
  ['dimension', 'height: 50dvh'],
  ['dimension', 'width: calc(var(--unit) * 12)'],
  ['dimension', 'opacity: 0.5'],
  ['dimension', 'transition: all 200ms'],
  ['dimension', 'border-width: 2px'],
  ['font', 'font: bold 1em Arial'],
  ['font', 'font-weight: 700'],
  ['font', 'text-transform: uppercase'],
  ['text', 'content: "▶"'],
  ['text', 'content: "Fleet size"'],
  ['color', 'column-rule-color: red'],
  ['color', 'color: var(--color-text, red)'],
  ['dimension', 'flex: 0 0 300px'],
  ['dimension', 'z-index: 99'],
  ['dimension', 'order: 7'],
  ['dimension', 'grid-template-columns: 200px 1fr'],
  ['dimension', 'grid-template-columns: repeat(12, 1fr)'],
];
for (const [cause, declaration] of STYLES)
  test(`finds a ${cause} in a style: ${declaration}`, () => {
    const messages = newMessages(write(STYLE, `.panel { ${declaration}; }`)(CODE));
    assert.deepEqual(messages, [`${STYLE}: This ${cause} is not in a theme: ${declaration};`]);
  });

/** The theme gives the widths of the screens, and a style must not count the items of a page. */
for (const rule of [
  '@media (max-width: 600px) { .panel { margin: 0; } }',
  '.panel:nth-child(5) { margin: 0; }',
])
  test(`finds a number in a rule: ${rule}`, () => {
    assert.match(
      newMessages(write(STYLE, rule)(CODE)).join('\n'),
      /This dimension is not in a theme/,
    );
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
  ['const a = <p>Flights</p>;', /label table: Flights/],
  ['const a = <p>flights</p>;', /label table: flights/],
  ["const a = <p>{isOne ? 'A b' : 'C d'}</p>;", /label table: A b/],
  ['const a = <p>{`$' + '{number} flights`}</p>;', /label table: flights/],
  ["const a = <p>{number + ' km'}</p>;", /label table: km/],
  ["const name = isAll ? 'flights' : 'x'; const a = <p>{name}</p>;", /label table: flights/],
  ['const a = <b aria-label="open">{text}</b>;', /label table: open/],
  ['const a = <p>{share}%</p>;', /label table: %/],
  ['const a = <p>{first}, {next}</p>;', /label table: ,/],
  ['const a = <a href="https://example.com">{24}</a>;', /This number is not in a table.*: 24/],
  ['const a = <a href={`#/airline/$' + '{id}`}>{name}</a>;', /Only the frame can write an address/],
  ['const a = <Key address="#/players">{name}</Key>;', /Only the frame can write an address/],
  ['history.back();', /Only the frame can change the address: history\.back/],
  ['window.history.back();', /Only the frame can change the address: window\.history/],
  ['location.assign(address);', /Only the frame can change the address: location\.assign/],
  ['window.location.hash = address;', /Only the frame can change the address: window\.location/],
  ["const HOME = 'players';", /identifier "players" of tables\/pages\.json/],
  ["thisPage.open('players');", /identifier "players" of tables\/pages\.json/],
];
for (const [code, message] of VIEWS)
  test(`finds the error in a view: ${code}`, () => {
    assert.match(newMessages(write(PART, code)(CODE)).join('\n'), message);
  });

/** The model and the tools must get these values from a table, a theme, or the constants. */
const VALUES: readonly (readonly [code: string, message: RegExp])[] = [
  ['const a = 0x18;', /This number .*: 0x18/],
  ['const a = 1e3;', /This number .*: 1e3/],
  ['const a = 1_500;', /This number .*: 1_500/],
  ['const a = 24n;', /This number .*: 24n/],
  ["const a = Number('24');", /This number .*: 24/],
  ['const a = /^x{24}$/;', /This number .*x\{24\}/],
  ['const a = 2 * 2 * 2;', /This number .*: 2/],
  ["const a = '2026-12-15';", /This number .*: 2026-12-15/],
  ["const a = 'km';", /label table: km/],
  ["const a = items.join(', ');", /label table: ,/],
  ["const a = items.join(' and ');", /label table: and/],
  ['const a = `$' + '{first} / $' + '{next}`;', /label table: \//],
  ['const a = `$' + '{item}: $' + '{message}`;', /label table: :/],
  ["const a = countryId === 'PT';", /label table: PT/],
  ["const a = airlineId === 'lusovia';", /label table: lusovia/],
  ["const a = 'fleet' === areaId;", /identifier "fleet"/],
  ["const a = ['map', 'airlines'].includes(itemId);", /identifier "map" of tables\/pages\.json/],
  ["const a = new Set(['inactive']);", /identifier "inactive" of tables\/statuses\.json/],
  ["switch (row.id) { case 'removed': break; }", /identifier "removed" of tables\/statuses/],
  ["const a = open ? label('noText') : name;", /There is no row "noText" in tables\/labels/],
];
for (const path of ['src/model/status.ts', 'tools/show.ts'])
  for (const [code, message] of VALUES)
    test(`finds the value in ${path}: ${code}`, () => {
      assert.match(newMessages(write(path, code)(CODE)).join('\n'), message);
    });

test('finds a value in the file of Vite, and a text in the first page', () => {
  const messagesWith = (path: string, text: string) =>
    newMessages(write(path, text)(CODE)).join('\n');
  assert.match(messagesWith('vite.config.ts', 'const a = { port: 8080 };'), /This number .*: 8080/);
  assert.match(messagesWith('index.html', '<p>It starts</p>'), /label table: It starts/);
  assert.match(messagesWith('index.html', '<p title="Now"></p>'), /label table: Now/);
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
  [
    'the names of the browser in a part',
    {
      [PART]: [
        "const isKey = event.key === 'Escape' || event.key === 'Enter';",
        "const Element = isFirst ? 'h1' : 'h2';",
        'const a = <div role="group" aria-live="polite" />;',
        "const b = <b>{first}{' '}{next}</b>;",
      ].join('\n'),
    },
  ],
  [
    'a word that a type gives',
    { [PART]: "type Size = 'little' | 'large';\nconst isSmall = size === 'little';" },
  ],
  [
    'the previous page that a page gets from the frame',
    {
      'src/view/pages/map/airport-details.tsx':
        'const a = <Back to={props.back} />;\nconst b = <Title back={props.back}>{name}</Title>;',
    },
  ],
  [
    'usual mathematics, and a local item with the name "location"',
    {
      'src/model/status.ts':
        'const last = items[items.length - 1];\nconst half = size / 2;\nconst location = find(last);\nconst x = location.x;',
    },
  ],
  [
    'the names of other software in a tool',
    {
      'tools/register-file.ts':
        "answer.setHeader('Content-Type', 'application/json');\nconst text = data.toString('utf-8');",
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

const schemaAt = (path: string) => JSON.parse(readFileSync(`schemas/${path}.schema.json`, 'utf8'));
const ofTable = (kind: string, field: string) =>
  schemaAt(`tables/${kind}`).properties[field].enum ?? [];
const common = (name: string) => schemaAt('common').$defs[name].enum;

/** Finds the words of a type in `types.ts`, for example `type CongestionName = 'low' | 'moderate'`. */
function wordsOf(type: string): string[] {
  const text = readFileSync('src/model/types.ts', 'utf8');
  const [, words = ''] = new RegExp(`(?:type |readonly )${type}(?: =|:)([^;]*);`).exec(text) ?? [];
  return [...words.matchAll(/'([^']*)'/g)].map(([, word = '']) => word);
}

for (const [type, words] of [
  ['FunctionName', common('function')],
  ['CongestionName', common('congestion')],
  ['PanelWidth', ofTable('panels', 'width')],
  ['measure', ofTable('levels', 'measure')],
  ['LinkedKind', schemaAt('tables/pages').properties.opens.items.enum],
] as const)
  test(`the type "${type}" has the words of its schema`, () => {
    assert.ok(words.length > 1);
    assert.deepEqual(wordsOf(type).sort(), [...words].sort());
  });

test('the model reads each use that the form table can contain', () => {
  // The dashboard shows the answer to a question with the last use, and the model does not read it.
  assert.deepEqual([...Object.keys(USES), 'showOnly'].sort(), [...common('use')].sort());
});
