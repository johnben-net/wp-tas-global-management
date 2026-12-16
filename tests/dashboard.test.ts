// All pages open, also after the owner adds, changes, or removes a unit.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import { openRegister } from '../src/model/results.ts';
import type { Files } from '../src/model/types.ts';
import { readFiles } from '../tools/read-files.ts';
import { add, addRow, type Data, edit, rowIn } from './sample.ts';
import { SAMPLE_DATE, sampleWorld } from './sample-world.ts';

// Node.js cannot read a view or a style. Thus, Vite changes them first.
const vite = await createServer({ appType: 'custom', server: { middlewareMode: true, ws: false } });
after(() => vite.close());
const { App } = await vite.ssrLoadModule('/src/view/app.tsx');
const { makeDashboard } = await vite.ssrLoadModule('/src/view/dashboard.ts');

const SAMPLE = sampleWorld();
const rowsOf = (files: Files, path: string): Data[] => JSON.parse(files.get(path) ?? '').rows;

const START = { isSample: true, readLand: () => Promise.reject(new Error('There is no land.')) };

const htmlOf = (files: Files, address: string, date = SAMPLE_DATE): string =>
  renderToString(
    createElement(App, { dashboard: makeDashboard(openRegister(files, date), START), address }),
  ).replace(/<!-- -->/g, '');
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

test('the links open a page for each airline', () => {
  const { airlines } = openRegister(SAMPLE, SAMPLE_DATE).results;
  const pages = openAll(SAMPLE);
  for (const id of airlines.keys()) assert.ok(pages.has(`#/airline/${id}`), id);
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
  for (const words of ['No FLYING airline', 'Change the player to DORMANT', 'UBN to PEK'])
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
        labels.rows = labels.rows.filter(({ id }: Data) => id !== 'fleetSize');
      }),
    /fleetSize/,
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
  assert.match(text, /Show 19 more of 69/);
  assert.doesNotMatch(text, /air-69/);
});
