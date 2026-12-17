// A sample register with sample players and airlines. The tests have their tables in `tests/tables/`.
// Thus, the owner can change a mechanic in `tables/` or the world data, and the tests stay correct.

import { checkPullRequest } from '../src/model/change-checks.ts';
import { isIn } from '../src/model/register.ts';
import type { Files } from '../src/model/types.ts';
import { readFiles } from '../tools/read-files.ts';

// The tests change the data before they know its type.
// biome-ignore lint/suspicious/noExplicitAny: a test can make data that does not agree with a type.
export type Data = any;

export const LABELS = 'tables/labels.json';

const START = '2026-12-15';

const row = (id: string, fields: object) => ({
  id,
  label: id,
  startDate: START,
  endDate: null,
  ...fields,
});
const change = (field: string, id: string, at: string, staffId = 'pat') => ({
  [field]: id,
  at,
  staffId,
  cause: 'Sample cause',
});

/** A different number for each identifier, in the format of Discord. */
export const userIdOf = (id: string): string =>
  String(
    [...id].reduce((sum, letter) => sum * 31n + BigInt(letter.charCodeAt(0)), 0n) % 10n ** 18n,
  ).padStart(18, '1');

const player = (id: string, tiers: readonly string[]) => ({
  schemaVersion: 1,
  id,
  discordName: id,
  discordUserId: userIdOf(id),
  startDate: START,
  statusChanges: [change('statusId', 'active', '2026-12-15T10:00Z')],
  tierChanges: tiers.map((tier, index) => change('tierId', tier, `2026-12-1${5 + index}T10:00Z`)),
  timeAway: [],
});

const airline = (id: string, playerId: string, status = 'active') => ({
  schemaVersion: 1,
  id,
  playerId,
  startDate: START,
  statusChanges: [change('statusId', status, '2026-12-15T10:00Z')],
});

export const submission = (airlineId: string, sentAt: string, staffId = 'pat') => ({
  schemaVersion: 1,
  id: `${airlineId}-${sentAt.replace(/[-:Z]/g, '').toLowerCase()}`,
  airlineId,
  sentAt,
  staffId,
  answers: {
    airlineName: airlineId,
    iataCode: 'SA',
    icaoCode: 'SMP',
    country: 'MN',
    airlineType: 'fsc',
    fleet: [{ aircraftId: 'B738', number: 12 }],
    hubs: [{ airportId: 'UBN', dailyMovements: 40 }],
    totalRoutes: 18,
  },
});

const area = (areaId: string) => ({ areaId, letterId: 'letterA', notes: ['Sample note'] });

export const evaluation = (
  airlineId: string,
  submissionId: string,
  acceptedAt: string,
  areas: readonly string[],
  staffId = 'pat',
) => ({
  schemaVersion: 1,
  id: `${airlineId}-${acceptedAt.replace(/[-:Z]/g, '').toLowerCase()}`,
  submissionId,
  acceptedAt,
  staffId,
  areas: areas.map(area),
  afterAirlineId: null,
  sources: [],
});

export const SUBMISSION = 'records/submissions/steppe-air/20261216t0900.json';
export const EVALUATION = 'records/evaluations/steppe-air/20261216t1200.json';

/** One runway from the west to the east. */
export const runway = (changes: Data): Data => ({
  start: '09',
  end: '27',
  length: 3000,
  width: 45,
  surfaceId: 'asphalt',
  direction: 90,
  latitude: 45,
  longitude: 100,
  ...changes,
});

/** One terminal of UBN without gates. */
export const terminal = (id: string, changes: Data = {}): Data =>
  row(id, {
    airportId: 'UBN',
    terminalId: null,
    gates: [],
    numberOfGates: null,
    date: START,
    sourceId: 'sample',
    ...changes,
  });

/** The gates A1 to A9 of one terminal, in the table of OpenStreetMap. */
export const mapGates = (terminalId: string, changes: Data = {}): Data =>
  row(terminalId, {
    gates: [{ first: 'A1', last: 'A9' }],
    date: START,
    sourceId: 'sample',
    ...changes,
  });

const DATA: Readonly<Record<string, Data>> = {
  'world/sources.json': [
    row('sample', {
      url: 'https://example.com',
      contents: 'Sample',
      credit: 'Sample',
      shortCredit: null,
    }),
  ],
  'world/countries.json': [
    row('MN', { departuresInYear: 9000, year: 2025, sourceId: 'sample' }),
    row('CN', { departuresInYear: null, year: null, sourceId: null }),
  ],
  'world/airports.json': ['UBN', 'PEK'].map((id) =>
    row(id, {
      countryId: id === 'UBN' ? 'MN' : 'CN',
      latitude: 45,
      longitude: 100,
      dailyMovements: 40,
      movementsDate: START,
      movementsSourceId: 'sample',
      isLarge: false,
      sourceId: 'sample',
    }),
  ),
  'world/surfaces.json': [row('asphalt', { sourceNames: ['ASP'] })],
  'world/runways.json': ['UBN', 'PEK'].map((id) =>
    row(id, { runways: [runway({})], sourceId: 'sample' }),
  ),
  'world/terminals.json': [],
  'world/map-gates.json': [],
  'world/capacities.json': ['UBN', 'PEK'].map((id) =>
    row(id, { movements: 60, period: 'day', date: START, sourceId: 'sample' }),
  ),
  'world/map-stands.json': [],
  'world/stands.json': [],
  'world/passengers.json': [],
  'world/aircraft.json': [
    row('B738', { service: 'passenger', sizeId: 'standard', sourceId: 'sample' }),
  ],
  'world/world-rules.json': [],
  'tables/staff.json': [
    row('lee', {
      discordUserId: userIdOf('lee'),
      gitHubAccount: 'owner-account',
      isOwner: true,
    }),
    row('pat', {
      discordUserId: userIdOf('pat'),
      gitHubAccount: 'pat-account',
      isOwner: false,
    }),
    row('kim', {
      discordUserId: userIdOf('kim'),
      gitHubAccount: 'kim-account',
      isOwner: false,
    }),
  ],
};

const RECORDS: Readonly<Record<string, Data>> = {
  'records/players/bo.json': player('bo', ['noClipper']),
  'records/players/kim.json': player('kim', ['noClipper', 'clipperSilver']),
  'records/airlines/steppe-air.json': airline('steppe-air', 'bo'),
  'records/airlines/kim-air.json': airline('kim-air', 'kim'),
  'records/airlines/old-air.json': airline('old-air', 'bo', 'inactive'),
  [SUBMISSION]: submission('steppe-air', '2026-12-16T09:00Z'),
  [EVALUATION]: evaluation('steppe-air', 'steppe-air-20261216t0900', '2026-12-16T12:00Z', [
    'scale',
    'network',
    'fleet',
    'world',
  ]),
  'records/audits/ubn-gru.json': {
    schemaVersion: 1,
    id: 'ubn-gru',
    airlineId: 'steppe-air',
    fromAirportId: 'UBN',
    toAirportId: 'PEK',
    service: 'passenger',
    question: 'Is there a demand for this route?',
    startedAt: '2026-12-16T09:00Z',
    staffId: 'kim',
    result: null,
  },
  'records/alliances/blue-sky.json': {
    schemaVersion: 1,
    id: 'blue-sky',
    name: 'Blue Sky',
    startDate: START,
    playerId: 'bo',
  },
};

/** These rows give a format, not a text. */
const FORMATS: Readonly<Record<string, string>> = {
  language: 'en-US',
  dateFormat: '{day} {month} {year}',
  list: '{first}, {next}',
  codePair: '{first} / {next}',
  itemMessage: '{item}: {message}',
};

/**
 * In the tests, each text is its identifier with the values, for example "rowStopped id=kim date=2026-12-16".
 * Thus, the owner can change all the texts and formats of the label table, and the tests stay correct.
 */
function withTestTexts(text: string): string {
  const table: Data = JSON.parse(text);
  for (const item of table.rows) {
    const values = [...item.label.matchAll(/\{(\w+)\}/g)].map(
      ([value, name]) => `${name}=${value}`,
    );
    item.label = FORMATS[item.id] ?? [item.id, ...new Set(values.sort())].join(' ');
  }
  return JSON.stringify(table);
}

const versionOf = (files: Files, path: string): number =>
  JSON.parse(files.get(`schemas/${path.replace('.json', '.schema.json')}`) ?? '{}').tableVersion;

export function sampleFiles(): Files {
  const files = new Map([
    // The code contains the identifiers of the labels. Thus, the tests use the same rows.
    ...[...readFiles('.')].filter(([path]) => isIn('schemas', path) || path === LABELS),
    ...readFiles('tests'),
  ]);
  files.set(LABELS, withTestTexts(files.get(LABELS) ?? ''));
  for (const [path, rows] of Object.entries(DATA))
    files.set(path, JSON.stringify({ schemaVersion: versionOf(files, path), rows }));
  for (const [path, record] of Object.entries(RECORDS)) files.set(path, JSON.stringify(record));
  return files;
}

/** Finds a row in the data of a table. */
export const rowIn = (table: Data, id: string): Data =>
  table.rows.find((item: Data) => item.id === id);

/** Gives a copy of the files with one file changed. */
export function edit(files: Files, path: string, task: (data: Data) => void): Files {
  const data: Data = JSON.parse(files.get(path) ?? '{}');
  task(data);
  return new Map(files).set(path, JSON.stringify(data));
}

export function add(files: Files, path: string, data: Data): Files {
  return new Map(files).set(path, JSON.stringify(data));
}

export function addRow(files: Files, path: string, id: string, fields: object): Files {
  return edit(files, path, (table) => table.rows.push(row(id, fields)));
}

/** Sends a pull request with all the files that are different, and gives the messages. */
export function sendFrom(before: Files, after: Files, gitHubAccount: string): string[] {
  const now = '2027-01-01T00:00Z';
  const request = { before, after, changedPaths: [], gitHubAccount, now };
  return checkPullRequest(request).map(({ message }) => message);
}
