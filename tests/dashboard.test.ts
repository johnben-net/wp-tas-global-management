// All pages open, also after the owner adds, changes, or removes a unit.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import { openRegister } from '../src/model/results.ts';
import type { Files } from '../src/model/types.ts';
import { readFiles } from '../tools/read-files.ts';
import { add, addRow, type Data, edit, rowIn, terminal } from './sample.ts';
import { SAMPLE_DATE, sampleWorld } from './sample-world.ts';

// Node.js cannot read a view or a style. Thus, Vite changes them first.
const vite = await createServer({ appType: 'custom', server: { middlewareMode: true, ws: false } });
after(() => vite.close());
const { App } = await vite.ssrLoadModule('/src/view/app.tsx');
const { makeDashboard } = await vite.ssrLoadModule('/src/view/dashboard.ts');
const { readTrail } = await vite.ssrLoadModule('/src/view/trail.ts');

const SAMPLE = sampleWorld();
const ONE_GATE = { first: 'A12', last: 'A12' };
const rowsOf = (files: Files, path: string): Data[] => JSON.parse(files.get(path) ?? '').rows;

const START = { isSample: true, readLand: () => Promise.reject(new Error('There is no land.')) };

const showTrail = (dashboard: unknown, trail: readonly string[]): string =>
  renderToString(createElement(App, { dashboard, trail })).replace(/<!-- -->/g, '');
const htmlOf = (files: Files, address: string, date = SAMPLE_DATE): string =>
  showTrail(makeDashboard(openRegister(files, date), START), [address]);
const textOf = (html: string) => html.replace(/<[^>]*>/g, '\n');

/** Opens all pages in the page table, and then all pages that a link opens. */
function openAll(files: Files, date = SAMPLE_DATE): Map<string, string> {
  const ids = rowsOf(files, 'tables/pages.json').map(({ id }) => `#/${id}`);
  const pages = new Map<string, string>();
  const next = ['', ...ids];
  for (const address of next) {
    if (pages.has(address)) continue;
    const html = htmlOf(files, address, date);
    pages.set(address, textOf(html));
    next.push(...[...html.matchAll(/href="(#[^"]*)"/g)].map(([, link = '']) => link));
  }
  return pages;
}

/** Opens all pages with the sample world, and makes sure that each value in them has a text. */
function showAll(files: Files): string {
  const pages = openAll(files);
  for (const [address, text] of pages)
    assert.doesNotMatch(text, /undefined|NaN|\[object|Infinity|\{\w+\}/, address);
  return [...pages.values()].join('\n');
}

const labelIn = (files: Files, id: string): string =>
  rowsOf(files, 'tables/labels.json').find((item) => item.id === id).label;

test('all pages open with the sample world', () => {
  const text = showAll(SAMPLE);
  const labels = ['outOfDate', 'unrated'].map((id) => labelIn(SAMPLE, id));
  for (const words of ['Lusovia', 'B4', '+30%', ...labels]) assert.ok(text.includes(words), words);
});

test('the map shows the runways, the terminals, and the gates of the selected airport', () => {
  const terminals = [
    { id: 'main', label: 'Main hall', numberOfGates: 12 },
    { id: 'closed', label: 'Closed hall' },
    { id: 'pier', label: 'Long pier', gates: [{ first: 'A6', last: 'A10' }, ONE_GATE] },
  ];
  const ofAirport = { airportId: 'LIS', sourceId: 'ourAirports' };
  const files = edit(SAMPLE, 'world/terminals.json', (table) =>
    table.rows.push(...terminals.map((row) => terminal(row.id, { ...row, ...ofAirport }))),
  );
  const text = textOf(htmlOf(files, '#/map/LIS')).replace(/\s+/g, ' ');
  const words = [
    'runwayName end=20 start=02',
    'width=45',
    'Asphalt terminalsWithGates',
    'Main hall gates numberOfGates number=12',
    'Closed hall gates notGiven',
    'Long pier gates gateGroup first=A6 last=A10, A12',
    'number=12 Sources World map',
  ];
  for (const part of words) assert.ok(text.includes(part), `${part}: ${text}`);
  const withoutTerminals = textOf(htmlOf(SAMPLE, '#/map/LIS')).replace(/\s+/g, ' ');
  assert.match(withoutTerminals, /terminalsWithGates notGiven/);
});

test('the links open a page for each airline', () => {
  const { airlines } = openRegister(SAMPLE, SAMPLE_DATE).results;
  const pages = openAll(SAMPLE);
  for (const id of airlines.keys()) assert.ok(pages.has(`#/airline/${id}`), id);
});

/** The text of the key to go back, if it opens this address. The keys at the bottom do not count. */
function backKeyOf(html: string, address: string): string | undefined {
  const main = html.slice(0, html.indexOf('<nav'));
  const keys = [...main.matchAll(/<a class="[^"]*back[^"]*" href="([^"]*)"[^>]*>([^<]*)</g)];
  assert.ok(keys.length < 2, `${address} has ${keys.length} keys to go back`);
  return keys.find(([, link]) => link === address)?.[2];
}

test('each item that a link opens has a key to the previous page or item', () => {
  const dashboard = makeDashboard(openRegister(SAMPLE, SAMPLE_DATE), START);
  let number = 0;
  for (const address of openAll(SAMPLE).keys()) {
    if (address === '') continue;
    const main = showTrail(dashboard, [address]).split('<nav')[0] ?? '';
    const links = [...main.matchAll(/<a class="([^"]*)" href="(#[^"]*)"/g)]
      .filter(([, names = '']) => !names.includes('back'))
      .map(([, , link = '']) => link);
    for (const link of new Set(links)) {
      const label = backKeyOf(showTrail(dashboard, [address, link]), address);
      assert.ok(label, `${link} does not go back to ${address}`);
      number += 1;
    }
  }
  assert.ok(number > 50, `${number}`);
});

test('the key to go back has the name of the previous page or item', () => {
  const dashboard = makeDashboard(openRegister(SAMPLE, SAMPLE_DATE), START);
  const cases: readonly (readonly [string, string, string])[] = [
    ['#/airports', '#/map/LIS', 'Airports'],
    ['#/countries', '#/map/PT', 'Countries'],
    ['#/map', '#/map/LIS', 'World map'],
    ['#/map/PT', '#/map/lusovia', 'Portugal'],
    ['#/map/LIS', '#/map/lusovia', 'LIS'],
    ['#/map/lusovia', '#/map/LIS', 'Lusovia'],
    // The 2 pages show the same airline. Thus, its name is not sufficient.
    ['#/map/lusovia', '#/airline/lusovia', 'World map'],
    ['#/airlines', '#/airline/lusovia', 'Airlines'],
    ['#/staff', '#/airline/lusovia', 'Staff list'],
    ['#/players/tiago', '#/airline/lusovia', 'tiago'],
    ['#/airline/lusovia', '#/players/tiago', 'Lusovia'],
    ['#/airline/lusovia', '#/map/LIS', 'Lusovia'],
    ['#/map/no-item', '#/map/LIS', 'World map'],
  ];
  for (const [previous, address, label] of cases)
    assert.equal(backKeyOf(showTrail(dashboard, [previous, address]), previous), label, previous);
  // The first address of the browser can be empty.
  assert.equal(backKeyOf(showTrail(dashboard, ['', '#/map/LIS']), '#/map'), 'World map');
});

test('an item that a person opens first has a key to its list', () => {
  for (const [address, list, label] of [
    ['#/airline/lusovia', '#/airlines', 'Airlines'],
    ['#/airline/no-air', '#/airlines', 'Airlines'],
    ['#/map/LIS', '#/map', 'World map'],
    ['#/map/PT', '#/map', 'World map'],
    ['#/players/tiago', '#/players', 'Players'],
  ] as const)
    assert.equal(backKeyOf(htmlOf(SAMPLE, address), list), label, address);
  for (const { id } of rowsOf(SAMPLE, 'tables/pages.json').filter((row) => row.parentId === null))
    assert.doesNotMatch(htmlOf(SAMPLE, `#/${id}`), /<a class="[^"]*back/, id);
});

test('the trail becomes shorter when a person goes back', () => {
  const open = (...addresses: string[]) =>
    addresses.reduce((trail, address) => readTrail(null, trail, address), ['#/airports']);
  assert.deepEqual(open('#/map/LIS', '#/map/lusovia', '#/map/LIS'), ['#/airports', '#/map/LIS']);
  assert.deepEqual(open('#/map/LIS', '#/map/LIS'), ['#/airports', '#/map/LIS']);
  assert.deepEqual(open('#/map/LIS', '#/airports'), ['#/airports']);
  assert.deepEqual(open('#/map/LIS', '#/players'), ['#/players']);
  assert.deepEqual(open('#/map/LIS', ''), ['']);
});

test('the keys of the browser and a new start give the trail of that page again', () => {
  const trail = ['#/airports', '#/map/LIS', '#/map/lusovia'];
  // A person goes back or forward. Then, the browser gives the trail of the page that it opens.
  assert.deepEqual(readTrail(['#/airports', '#/map/LIS'], trail, '#/map/LIS'), trail.slice(0, 2));
  assert.deepEqual(readTrail(trail, trail.slice(0, 1), '#/map/lusovia'), trail);
  // A person opens the same page again. Then, the dashboard does not know the previous trail.
  assert.deepEqual(readTrail(trail, [], '#/map/lusovia'), trail);
  // A state of a different page, or of different software, does not apply.
  for (const state of [null, {}, 'text', [1], ['#/airports'], []])
    assert.deepEqual(readTrail(state, [], '#/map/LIS'), ['#/map/LIS']);
});

test('if the page with the list stops, the key to go back opens the first page', () => {
  const files = edit(SAMPLE, 'tables/pages.json', (pages) => {
    rowIn(pages, 'airlines').endDate = '2027-01-01';
  });
  const main = htmlOf(files, '#/airline/lusovia').split('<nav')[0] ?? '';
  assert.equal(backKeyOf(`${main}<nav`, '#/map'), 'World map');
});

test('one row changes the position and the width of a panel, or removes it', () => {
  const titlesOf = (files: Files) =>
    [...htmlOf(files, '#/airline/lusovia').matchAll(/<h2[^>]*>([^<]*)</g)].map(([, text]) => text);
  const first = titlesOf(SAMPLE);
  assert.equal(first[0], 'Rating');
  const changed = edit(SAMPLE, 'tables/panels.json', (panels) => {
    Object.assign(rowIn(panels, 'fleet'), { sequence: 1, width: 'twoThirds', label: 'Aircraft' });
    rowIn(panels, 'areas').endDate = '2027-01-01';
  });
  assert.deepEqual(titlesOf(changed), [
    'Aircraft',
    ...first.filter((text) => !['Fleet', 'Rating of each area'].includes(text ?? '')),
  ]);
  assert.match(htmlOf(changed, '#/airline/lusovia'), /<div class="[^"]*twoThirds[^"]*"><section/);
});

const columnsOf = (files: Files, address: string) =>
  [...htmlOf(files, address).matchAll(/<th [^>]*scope="col">(?:<[^>]*>)?([^<]*)</g)].map(
    ([, name]) => name,
  );

test('if a panel stops, its answers stay on the page of the airline', () => {
  const stopped = edit(SAMPLE, 'tables/panels.json', (panels) => {
    for (const id of ['hubs', 'fleet', 'profile']) rowIn(panels, id).endDate = '2026-12-17';
  });
  const questions = rowsOf(SAMPLE, 'tables/form.json')
    .filter(({ use }) => ['hubs', 'fleet', 'routes'].includes(use))
    .map(({ label }) => label);
  assert.equal(questions.length, 3);
  for (const [files, isShown] of [
    [SAMPLE, false],
    [stopped, true],
  ] as const) {
    const lines = textOf(htmlOf(files, '#/airline/lusovia')).split('\n');
    for (const label of questions) assert.equal(lines.includes(label), isShown, label);
  }
});

test('one change in the list table changes the columns of a page', () => {
  const names = columnsOf(SAMPLE, '#/airlines');
  assert.ok(names.length > 2);
  const changeList = (task: (list: Data) => void) =>
    edit(SAMPLE, 'tables/lists.json', (table) => task(rowIn(table, 'airlines')));
  const inOtherSequence = changeList((list) => list.columns.reverse());
  assert.deepEqual(columnsOf(inOtherSequence, '#/airlines'), names.toReversed());
  const withoutOne = changeList((list) => list.columns.splice(1, 1));
  assert.deepEqual(columnsOf(withoutOne, '#/airlines'), names.toSpliced(1, 1));
  const withOtherName = changeList((list) => {
    list.columns[0].labelId = 'sequence';
  });
  assert.deepEqual(columnsOf(withOtherName, '#/airlines'), ['sequence', ...names.slice(1)]);
  const stopped = changeList((list) => {
    list.endDate = '2026-12-17';
  });
  assert.deepEqual(columnsOf(stopped, '#/airlines'), []);
});

test('one change in the facts table changes the values in a panel', () => {
  const namesIn = (files: Files) =>
    [...htmlOf(files, '#/airline/lusovia').matchAll(/<dt[^>]*>([^<]*)</g)].map(([, name]) => name);
  const names = namesIn(SAMPLE);
  const withoutOne = edit(SAMPLE, 'tables/facts.json', (table) =>
    rowIn(table, 'rating').values.splice(1, 1),
  );
  assert.deepEqual(namesIn(withoutOne), names.toSpliced(1, 1));
});

test('the list of a country has the name of the country', () => {
  const titleOf = (address: string) => /<h2[^>]*>([^<]*)</.exec(htmlOf(SAMPLE, address))?.[1];
  assert.equal(titleOf('#/map/PT'), 'Portugal');
  assert.equal(titleOf('#/map'), 'airlines');
});

test('the staff list shows each problem in the data', () => {
  const path = 'records/players/drew.json';
  const files = edit(SAMPLE, path, (player) => {
    player.discordName = '';
  });
  const { problems } = openRegister(files, SAMPLE_DATE).results;
  const text = textOf(htmlOf(files, '#/staff'));
  assert.ok(problems.some((problem) => problem.path === path));
  // Some symbols are different in the HTML text.
  for (const { path, message } of problems)
    for (const words of [path, message.split(/["'&<>]/)[0] ?? '']) assert.ok(text.includes(words));
  assert.ok(!textOf(htmlOf(SAMPLE, '#/staff')).includes(path));
});

test('the staff list uses the names in the tables', () => {
  const files = edit(SAMPLE, 'tables/statuses.json', (statuses) => {
    rowIn(statuses, 'active').label = 'FLYING';
    rowIn(statuses, 'inactive').label = 'DORMANT';
  });
  const text = textOf(htmlOf(files, '#/staff'));
  for (const words of ['No FLYING airline', 'changePlayer status=DORMANT', 'from=UBN to=PEK'])
    assert.ok(text.includes(words), words);
  assert.doesNotMatch(text, /ACTIVE/);
});

test('the address of a player shows only this player', () => {
  const text = textOf(htmlOf(SAMPLE, '#/players/tiago'));
  assert.ok(text.includes('Lusovia'));
  assert.ok(!text.includes('Fjordlys'));
});

// These 2 tests use the tables of the repository. They do not examine values, because the owner can change them.
test('all pages open with the data of the repository', () => {
  const today = new Date().toISOString().slice(0, 10);
  assert.ok(openAll(readFiles('.'), today).size > 0);
});

test('all pages open with the sample world and the tables of the repository', () => {
  const tables = new Map([...readFiles('.')].filter(([path]) => path.startsWith('tables/')));
  assert.match(showAll(sampleWorld(tables)), /Lusovia/);
});

test('an address that is not correct shows a message', () => {
  for (const address of ['#/other', '#/airline/no-air', '#/airline', '#/airline/%'])
    assert.ok(textOf(htmlOf(SAMPLE, address)).includes(labelIn(SAMPLE, 'notFound')), address);
});

const FORM = 'tables/form.json';
const AREA = { startDate: '2026-01-01', examine: 'The brand', needsPreviousSubmission: false };

const CHANGES: readonly [string, (files: Files) => Files, RegExp][] = [
  [
    'a new question',
    (files) => {
      const fields = {
        label: 'Slogan',
        type: 'text',
        use: 'showOnly',
        necessary: false,
        help: null,
        example: ['Fly'],
      };
      const name = 'records/submissions/lusovia/20270310t0800.json';
      return edit(addRow(files, FORM, 'slogan', fields), name, ({ answers }) => {
        answers.slogan = 'Fly blue';
      });
    },
    /Slogan\s+Fly blue/,
  ],
  [
    'a question that stopped',
    (files) =>
      edit(files, FORM, (form) => {
        rowIn(form, 'parentCompany').endDate = '2027-03-15';
      }),
    /Grupo Lusovia/,
  ],
  [
    'a new area',
    (files) =>
      edit(
        addRow(files, 'tables/areas.json', 'brand', { ...AREA, startDate: '2027-03-19' }),
        'tables/areas.json',
        (areas) => {
          rowIn(areas, 'scale').label = 'Dimensions';
        },
      ),
    /Dimensions/,
  ],
  [
    'a new letter, and a letter with a different function',
    (files) =>
      edit(files, 'tables/letters.json', (letters) => {
        // The previous evaluations do not know this letter. Thus, it starts after them.
        const fields = { label: 'A+', sequence: 5, startDate: '2027-03-19' };
        letters.rows.push({ ...letters.rows[0], ...fields, id: 'letterAPlus' });
        rowIn(letters, 'letterB').label = 'BB';
        rowIn(letters, 'letterB').function = 'new';
      }),
    /BB4/,
  ],
  [
    'a new tier name',
    (files) =>
      edit(files, 'tables/tiers.json', (tiers) => {
        rowIn(tiers, 'noClipper').label = 'Member';
      }),
    /Member/,
  ],
  [
    'a new status',
    (files) =>
      edit(
        edit(files, 'tables/statuses.json', ({ rows }) =>
          rows.push({ ...rows[0], id: 'paused', label: 'PAUSED', sequence: 15 }),
        ),
        'records/airlines/lusovia.json',
        ({ statusChanges }) =>
          statusChanges.push({ ...statusChanges[0], statusId: 'paused', at: '2027-03-15T10:00Z' }),
      ),
    /PAUSED/,
  ],
  [
    'a new level',
    (files) =>
      edit(files, 'tables/levels.json', ({ rows }) =>
        rows.push({ ...rows[0], id: 'veryLow', label: 'Very low', sequence: 5, maximum: 0.3 }),
      ),
    /Very low/,
  ],
  [
    'a different text',
    (files) =>
      edit(files, 'tables/labels.json', (labels) => {
        rowIn(labels, 'fleetSize').label = 'Total aircraft';
      }),
    /Total aircraft/,
  ],
  [
    'a label that is missing',
    (files) =>
      edit(files, 'tables/labels.json', (labels) => {
        labels.rows = labels.rows.filter(({ id }: Data) => id !== 'findAirline');
      }),
    /findAirline/,
  ],
];

for (const [name, change, expected] of CHANGES)
  test(`all pages open after this change: ${name}`, () => {
    const files = change(SAMPLE);
    assert.deepEqual(openRegister(files, SAMPLE_DATE).results.problems, []);
    assert.match(showAll(files), expected);
  });

test('the map opens with an airline, an airport, or a country', () => {
  const show = (id: string) => textOf(htmlOf(SAMPLE, `#/map/${id}`));
  assert.match(show('lusovia'), /tiago/);
  assert.match(show('LIS'), /Humberto/);
  const portugal = show('PT');
  assert.match(portugal, /Lusovia/);
  assert.doesNotMatch(portugal, /Thistle/);
  // An airport can have no airline after some time. Then, its address shows the list.
  assert.match(show('no-item'), /Thistle/);
});

test('if the map stops, the lists of airports and countries continue without links', () => {
  const files = edit(SAMPLE, 'tables/pages.json', (pages) => {
    rowIn(pages, 'map').endDate = '2027-01-01';
  });
  for (const page of ['airports', 'countries']) {
    assert.match(htmlOf(SAMPLE, `#/${page}`), /href="#\/map\//);
    const html = htmlOf(files, `#/${page}`);
    assert.doesNotMatch(html, /href="#\/map/);
    assert.match(html, /Lusovia/);
  }
});

test('one change in the page table changes all links to the same items', () => {
  const files = edit(SAMPLE, 'tables/pages.json', (pages) => {
    rowIn(pages, 'map').opens = ['countries'];
    rowIn(pages, 'players').opens = ['players', 'airports'];
    rowIn(pages, 'staff').opens = ['airlines'];
    rowIn(pages, 'airline').opens = [];
  });
  assert.match(htmlOf(files, '#/airports'), /href="#\/players\/LIS"/);
  assert.doesNotMatch(htmlOf(files, '#/airports'), /href="#\/map\//);
  for (const page of ['airlines', 'players', 'staff', 'map/lusovia']) {
    assert.match(htmlOf(files, `#/${page}`), /href="#\/staff\/lusovia"/, page);
    assert.doesNotMatch(htmlOf(files, `#/${page}`), /href="#\/airline\//, page);
  }
});

test('if a page stops, its links become usual text, and the other pages stay', () => {
  const stop = (id: string) =>
    edit(SAMPLE, 'tables/pages.json', (pages) => {
      rowIn(pages, id).endDate = '2027-01-01';
    });
  assert.match(htmlOf(SAMPLE, '#/airlines'), /href="#\/airline\/lusovia"/);
  const withoutAirline = htmlOf(stop('airline'), '#/airlines');
  assert.doesNotMatch(withoutAirline, /href="#\/airline\//);
  assert.match(withoutAirline, /Lusovia/);
  const withoutList = htmlOf(stop('airlines'), '#/airline/lusovia');
  assert.doesNotMatch(withoutList, /href="#\/airlines"/);
  assert.match(withoutList, /Lusovia/);
});

test('a defective record does not stop the pages', () => {
  const files = edit(SAMPLE, 'records/airlines/amberline.json', (airline) => {
    airline.playerId = 'no-person';
  });
  const text = showAll(files);
  assert.doesNotMatch(text, /Amberline/);
  assert.match(text, /Lusovia/);
});

test('a page that gets a new name has this name in its title and its links', () => {
  const files = edit(SAMPLE, 'tables/pages.json', (pages) => {
    rowIn(pages, 'airlines').label = 'Carriers';
  });
  assert.match(htmlOf(files, '#/airlines'), /<h1[^>]*>Carriers</);
  assert.match(htmlOf(files, '#/airline/lusovia'), /<a [^>]*href="#\/airlines">Carriers</);
});

test('a register without airlines shows its message, not the one for the filters', () => {
  const files = new Map([...SAMPLE].filter(([path]) => !path.startsWith('records/')));
  for (const page of ['map', 'airlines', 'airports', 'countries']) {
    const text = textOf(htmlOf(files, `#/${page}`));
    assert.ok(text.includes(labelIn(files, 'emptyRegister')), page);
    for (const id of ['noAirlines', 'noAirports', 'noCountries'])
      assert.ok(!text.includes(labelIn(files, id)), page);
  }
});

test('a long list shows only some airlines first', () => {
  let files = SAMPLE;
  const airline = JSON.parse(files.get('records/airlines/lusovia.json') ?? '');
  for (let number = 10; number < 70; number += 1) {
    const id = `air-${number}`;
    files = add(files, `records/airlines/${id}.json`, { ...airline, id });
  }
  const text = textOf(htmlOf(files, '#/airlines'));
  assert.match(text, /showMore added=19 number=69/);
  assert.doesNotMatch(text, /air-69/);
});
