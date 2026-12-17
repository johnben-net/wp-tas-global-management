// A sample role-play world with many airlines. All the players and airlines are made for tests.
// The command `npm run sample` shows it on the dashboard, and the tests open all pages with it.

import { isOfPlayer } from '../src/model/submissions.ts';
import { appliesAt } from '../src/model/time.ts';
import type { Files } from '../src/model/types.ts';
import { readFiles } from '../tools/read-files.ts';
import { addRow, type Data, edit } from './sample.ts';
import { type Areas, type Changes, World } from './world.ts';

/** The register is on this date. All the dates in this file are before it. */
export const SAMPLE_DATE = '2027-03-20';
const START = '2026-12-16';

type Numbers = Readonly<Record<string, number>>;

interface SampleForm {
  readonly sentOn: string;
  readonly fleet: Numbers;
  readonly hubs: Numbers;
  readonly routes: number;
  /** If true, the submission has no evaluation. */
  readonly isNew?: boolean;
  readonly after?: string;
  /** An area that is missing has the letter A. The areas give the letter of the airline. */
  readonly areas?: Areas;
}

interface SampleAirline {
  readonly name: string;
  readonly codes: string;
  readonly country: string;
  /** If this is missing, the airline is an FSC. */
  readonly type?: string;
  readonly player: string;
  readonly statuses?: Changes;
  readonly other?: Readonly<Record<string, unknown>>;
  readonly forms: readonly SampleForm[];
}

const AIRCRAFT: Readonly<Record<string, string>> = {
  A20N: 'Airbus A320neo',
  A21N: 'Airbus A321neo',
  A339: 'Airbus A330-900',
  A359: 'Airbus A350-900',
  AT76: 'ATR 72-600',
  B38M: 'Boeing 737 MAX 8',
  B77W: 'Boeing 777-300ER',
  B789: 'Boeing 787-9',
  DH8D: 'De Havilland Dash 8-400',
  E295: 'Embraer E195-E2',
};

const TIERS: Readonly<Record<string, Changes>> = {
  maren: [['clipperSilver', '2027-01-25']],
  anke: [
    ['clipperSilver', '2027-01-20'],
    ['clipperGold', '2027-03-18'],
  ],
  wanjiku: [['clipperSilver', '2027-02-02']],
  marlow: [['clipperSilver', '2027-01-25']],
};

/** The changes of the status after the start. */
const STATUSES: Readonly<Record<string, Changes>> = {
  devon: [['inactive', '2027-03-01']],
};

/** Each departure airport has a text with its arrival airports. This makes a route list. */
const routesFrom = (airports: Readonly<Record<string, string>>) =>
  Object.entries(airports).flatMap(([fromAirportId, destinations]) =>
    destinations.split(' ').map((toAirportId) => ({
      fromAirportId,
      toAirportId,
      service: 'passenger',
    })),
  );

const ROUTES_OF_LUSOVIA = routesFrom({
  LIS: [
    'OPO FNC PDL MAD BCN CDG LHR AMS FRA ZRH MXP FCO DUB CPH GVA LUX RAK DSS RAI SID LAD MPM',
    'GRU GIG REC FOR SSA BSB CNF JFK EWR BOS YYZ MIA',
  ].join(' '),
  OPO: 'FNC CDG LHR GVA LUX ZRH MAD BCN GRU GIG EWR BRU NTE LYS TLS BSL',
  PDL: 'FNC OPO BOS YYZ TER HOR',
});

const AIRLINES: Readonly<Record<string, SampleAirline>> = {
  fjordlys: {
    name: 'Fjordlys',
    codes: 'FJ / FJL',
    country: 'NO',
    player: 'maren',
    forms: [
      {
        sentOn: START,
        fleet: { AT76: 16, E295: 12, A21N: 6 },
        hubs: { OSL: 108, BGO: 70, TOS: 42 },
        routes: 38,
      },
      {
        sentOn: '2027-03-02',
        fleet: { AT76: 16, E295: 14, A21N: 8 },
        hubs: { OSL: 118, BGO: 74, TOS: 126 },
        routes: 41,
      },
    ],
  },
  amberline: {
    name: 'Amberline',
    codes: 'AL / AMB',
    country: 'DE',
    player: 'anke',
    forms: [
      {
        sentOn: '2027-02-20',
        fleet: { A20N: 96, A21N: 44, E295: 30, A359: 34, B789: 18 },
        hubs: { FRA: 486, MUC: 352, HAM: 74 },
        routes: 168,
        after: 'fjordlys',
      },
    ],
  },
  kilima: {
    name: 'Kilima Airways',
    codes: 'KM / KMA',
    country: 'KE',
    player: 'wanjiku',
    forms: [
      {
        sentOn: '2027-01-28',
        fleet: { AT76: 6, B38M: 7, B789: 2 },
        hubs: { NBO: 58, MBA: 20 },
        routes: 19,
        after: 'fjordlys',
      },
    ],
  },
  lusovia: {
    name: 'Lusovia',
    codes: 'LV / LSV',
    country: 'PT',
    player: 'tiago',
    other: { parentCompany: 'Grupo Lusovia', routeList: ROUTES_OF_LUSOVIA },
    forms: [
      {
        sentOn: '2026-12-17',
        fleet: { A20N: 30, A21N: 16, A339: 9, AT76: 8, E295: 8 },
        hubs: { LIS: 188, OPO: 64, PDL: 14 },
        routes: 41,
        after: 'fjordlys',
      },
      {
        sentOn: '2027-03-10',
        fleet: { A20N: 38, A21N: 24, A339: 13, AT76: 9, E295: 8 },
        hubs: { LIS: 436, OPO: 96, PDL: 18 },
        routes: 56,
        areas: {
          growth: ['C', '21 more aircraft in 83 days', 'No cause found'],
          network: ['B', 'Low demand for 3 long routes from Porto'],
          airports: ['A', '34 movements more than the fair share at Lisbon'],
        },
      },
    ],
  },
  cordillera: {
    name: 'Cordillera del Sur',
    codes: 'CS / CDS',
    country: 'CL',
    player: 'mateo',
    forms: [
      {
        sentOn: START,
        fleet: { A20N: 27, A21N: 8, B789: 5 },
        hubs: { SCL: 132, ANF: 24 },
        routes: 29,
        areas: { network: ['B', 'Low demand for 2 routes from Antofagasta'] },
      },
    ],
  },
  atlantica: {
    name: 'Atlântica Norte',
    codes: 'AN / ATN',
    country: 'PT',
    player: 'hart',
    forms: [
      {
        sentOn: '2027-02-03',
        fleet: { A20N: 46, A21N: 16 },
        hubs: { LIS: 318, FAO: 52 },
        routes: 44,
        areas: {
          network: ['C', 'Low demand for 14 routes from Faro'],
          fleet: ['C', '62 aircraft of one family, and 12 routes with low demand'],
        },
      },
    ],
  },
  thistle: {
    name: 'Thistle Airways',
    codes: 'TH / THS',
    country: 'GB',
    player: 'callum',
    forms: [
      {
        sentOn: '2027-02-12',
        fleet: { AT76: 14, A20N: 28, A21N: 10 },
        hubs: { EDI: 188, GLA: 82, ABZ: 34 },
        routes: 58,
        after: 'atlantica',
        areas: {
          scale: ['C', 'Not sufficient movements for 14 of the 52 aircraft'],
          network: ['C', 'Low demand for 18 routes from Aberdeen'],
        },
      },
      // A new form that the staff did not examine.
      {
        sentOn: '2027-03-18',
        fleet: { AT76: 14, A20N: 32, A21N: 12 },
        hubs: { EDI: 204, GLA: 82, ABZ: 34 },
        routes: 61,
        isNew: true,
      },
    ],
  },
  crown: {
    name: 'Crown Republic',
    codes: 'CR / CRN',
    country: 'US',
    player: 'marlow',
    forms: [
      {
        sentOn: '2027-03-01',
        fleet: { B38M: 410, A21N: 296, E295: 180, B789: 94, B77W: 52 },
        hubs: { ATL: 1264, DFW: 1088, ORD: 842, LAX: 1250, JFK: 388 },
        routes: 514,
        areas: {
          scale: ['D', '1,032 aircraft in the first form', 'No cause found'],
          network: ['D', '5 hubs with almost the same routes'],
          fleet: ['B', '2 types for the same routes'],
        },
      },
    ],
  },
  prairie: {
    name: 'Prairie Link',
    codes: 'PL / PRL',
    country: 'CA',
    player: 'devon',
    statuses: [
      ['active', START],
      ['inactive', '2027-02-20'],
    ],
    forms: [
      {
        sentOn: '2027-01-14',
        fleet: { DH8D: 18 },
        hubs: { YYC: 74 },
        routes: 22,
        areas: {
          scale: ['C', 'Not sufficient movements for 6 of the 18 aircraft'],
          network: ['C', 'Low demand for 8 routes'],
        },
      },
    ],
  },
  halcyon: {
    name: 'Halcyon Jet',
    codes: 'HJ / HCJ',
    country: 'US',
    player: 'drew',
    statuses: [
      ['active', START],
      ['inactive', '2027-01-20'],
      ['removed', '2027-02-04'],
    ],
    forms: [
      {
        sentOn: '2027-01-08',
        fleet: { B38M: 300, A21N: 110 },
        hubs: { JFK: 900 },
        routes: 420,
        areas: {
          scale: ['D', '410 aircraft with 1 hub'],
          network: ['D', '420 routes from 1 hub'],
        },
      },
    ],
  },
  saffron: {
    name: 'Saffron Air',
    codes: 'SF / SFR',
    type: 'lcc',
    country: 'IN',
    player: 'priya',
    forms: [
      {
        sentOn: '2027-03-18',
        fleet: { A20N: 42, AT76: 12 },
        hubs: { DEL: 186, BOM: 92 },
        routes: 48,
        isNew: true,
      },
    ],
  },
};

function answersOf({ name, codes, country, type, other }: SampleAirline, form: SampleForm) {
  const [iataCode, icaoCode] = codes.split(' / ');
  return {
    airlineName: name,
    iataCode,
    icaoCode,
    country,
    airlineType: type ?? 'fsc',
    fleet: Object.entries(form.fleet).map(([aircraftId, number]) => ({ aircraftId, number })),
    hubs: Object.entries(form.hubs).map(([airportId, dailyMovements]) => ({
      airportId,
      dailyMovements,
    })),
    totalRoutes: form.routes,
    ...other,
  };
}

/** An answer of each type, for a new question that is necessary. */
const ANSWERS: Readonly<Record<string, unknown>> = {
  text: 'Sample',
  number: 1,
  iataCode: 'XX',
  icaoCode: 'XXX',
  country: 'PT',
  airlineType: 'lcc',
  aircraftList: [{ aircraftId: 'A20N', number: 1 }],
  hubList: [{ airportId: 'LIS', dailyMovements: 1 }],
  routeList: [{ fromAirportId: 'LIS', toAirportId: 'OPO' }],
};

const rowsOn = (files: Files, path: string, date: string): Data[] =>
  JSON.parse(files.get(path) ?? '').rows.filter((row: Data) => appliesAt(row, date));

/**
 * The sample world. Its answers and its areas agree with the tables. Thus, a change of the owner in
 * the tables is also in the sample world. If there are no tables, it uses the tables of the tests.
 */
export function sampleWorld(tables: Files = new Map()): Files {
  const withoutStaff = [...tables].filter(([path]) => path !== 'tables/staff.json');
  const real = [...readFiles('.')].filter(([path]) =>
    /^world\/(airports|capacities|countries|passengers|runways|sources|stands|surfaces|terminals|map-gates|map-stands)\.json$/.test(
      path,
    ),
  );
  // Only the aircraft of this file stay in the table.
  let data: Files = edit(
    new Map([...new World().all(), ...real, ...withoutStaff]),
    'world/aircraft.json',
    (table) => {
      table.rows = [];
    },
  );
  for (const [id, label] of Object.entries(AIRCRAFT))
    data = addRow(data, 'world/aircraft.json', id, {
      label,
      service: 'passenger',
      sizeId: 'standard',
      sourceId: 'ourAirports',
    });
  const world = new World().with(data);
  for (const player of new Set(Object.values(AIRLINES).map((airline) => airline.player)))
    world.player(player, {
      statuses: [['active', START], ...(STATUSES[player] ?? [])],
      tiers: [['noClipper', START], ...(TIERS[player] ?? [])],
    });
  const first: Changes = [['active', START]];
  for (const [id, { player, statuses = first }] of Object.entries(AIRLINES))
    world.airline(id, { player, statuses });
  world.audit('gla-sin', 'thistle', '2027-03-16');

  const files = world.all();
  const answersOn = (date: string, given: Readonly<Record<string, unknown>>) =>
    Object.fromEntries(
      rowsOn(files, 'tables/form.json', date)
        .filter(({ id, necessary, use }) => id in given || (necessary && !isOfPlayer(use)))
        .map(({ id, type }) => [id, given[id] ?? ANSWERS[type]]),
    );
  const areasOn = (date: string, isFirst: boolean, given: Areas = {}): Areas =>
    Object.fromEntries(
      rowsOn(files, 'tables/areas.json', date)
        .filter(({ needsPreviousSubmission }) => !(isFirst && needsPreviousSubmission))
        .map(({ id }) => [id, given[id] ?? ['A']]),
    );
  const forms = Object.entries(AIRLINES)
    .flatMap(([id, airline]) =>
      airline.forms.map((form, index) => ({ id, airline, form, isFirst: index === 0 })),
    )
    .sort((a, b) => (a.form.sentOn < b.form.sentOn ? -1 : 1));
  for (const { id, airline, form, isFirst } of forms) {
    const { sentOn, isNew, after, areas } = form;
    const answers = answersOn(sentOn, answersOf(airline, form));
    if (isNew) world.submission(id, { sentOn, answers, isComplete: true });
    else
      world.rating(id, {
        sentOn,
        answers,
        isComplete: true,
        areas: areasOn(sentOn, isFirst, areas),
        ...(after === undefined ? {} : { after }),
      });
  }
  return world.all();
}
