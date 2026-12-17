// The values that the model gives to the world map and to the lists of airports and countries.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { describeAirlinePage } from '../src/model/airline-page.ts';
import {
  AIRPORT_SEQUENCES,
  choicesOfAirports,
  filterAirports,
  groupAirports,
  listAirports,
} from '../src/model/airport-list.ts';
import { COUNTRY_SEQUENCES, filterCountries, listCountries } from '../src/model/country-list.ts';
import { creditsOf } from '../src/model/credits.ts';
import { firstLayers } from '../src/model/globe-data.ts';
import { changeGroup } from '../src/model/groups.ts';
import { find } from '../src/model/register.ts';
import { openRegister } from '../src/model/results.ts';
import {
  describeSettings,
  filterOf,
  type MapFilter,
  NO_MAP_FILTER,
  readWorldMap,
  showMap,
} from '../src/model/world-map.ts';
import { type Data, edit, mapGates, rowIn, terminal } from './sample.ts';
import { SAMPLE_DATE, sampleWorld } from './sample-world.ts';

const mapOf = (files: ReturnType<typeof sampleWorld>) => {
  const open = openRegister(files, SAMPLE_DATE);
  return { open, map: readWorldMap(open) };
};
const { open, map } = mapOf(sampleWorld());
const airports = listAirports(open);
const countries = listCountries(open);
const idsOf = (items: readonly { readonly id: string }[]) => items.map(({ id }) => id);
const show = (changes: Partial<MapFilter>, itemId = '', showsRoutes = false) =>
  showMap(map, { ...NO_MAP_FILTER, ...changes }, itemId, showsRoutes);

test('the map has only the airlines with a hub in the shares', () => {
  const ids = idsOf(map.airlines);
  assert.ok(ids.includes('lusovia'));
  for (const id of ['saffron', 'prairie', 'halcyon']) assert.ok(!ids.includes(id), id);
});

test('the area of a symbol agrees with the movements, and the largest symbol has the scale 1', () => {
  const [first, ...others] = airports.toSorted((a, b) => b.movements - a.movements);
  assert.ok(first);
  assert.equal(first.point?.scale, 1);
  for (const { point, movements } of others)
    assert.ok(Math.abs((point?.scale ?? 0) ** 2 - movements / first.movements) < 1e-9);
});

test('a filter keeps an airport if one of its airlines stays', () => {
  const onlyPortugal = { ...NO_MAP_FILTER.airlines, selected: { country: 'PT' } };
  const portugal = show({ airlines: onlyPortugal });
  assert.deepEqual(idsOf(portugal.airlines), ['lusovia', 'atlantica']);
  assert.deepEqual(idsOf(portugal.globe.points).sort(), ['FAO', 'LIS', 'OPO', 'PDL']);
});

test('a filter of the airports also applies to their airlines', () => {
  const shared = show({ needsMoreAirlines: true });
  assert.deepEqual(idsOf(shared.globe.points), ['LIS']);
  assert.deepEqual(idsOf(shared.airlines), ['lusovia', 'atlantica']);
  const withoutLow = show({ removed: { congestion: ['low'] } });
  assert.ok(!idsOf(withoutLow.globe.points).includes('FRA'));
  assert.ok(!idsOf(withoutLow.airlines).includes('amberline'));
});

test('a person can remove the items without a value, and put them in the list again', () => {
  // Without these limits, an airport that has no traffic data has no capacity, and thus no level.
  const limits = ['runwayMovements', 'smallestStands', 'largeAirportStands'];
  const files = edit(sampleWorld(), 'tables/limits.json', (table) => {
    table.rows = table.rows.filter(({ id }: { id: string }) => !limits.includes(id));
  });
  const { map: incomplete } = mapOf(files);
  const pointsOf = (removed: MapFilter['removed']) =>
    idsOf(showMap(incomplete, { ...NO_MAP_FILTER, removed }, '', false).globe.points);
  const ids = incomplete.airports.filter(({ level }) => level === null).map(({ id }) => id);
  assert.deepEqual(ids, ['ANF']);
  const removed = changeGroup({}, 'congestion', '', false);
  assert.ok(!pointsOf(removed).includes('ANF'));
  assert.equal(pointsOf(removed).length, incomplete.airports.length - 1);
  const again = changeGroup(removed, 'congestion', '', true);
  assert.equal(pointsOf(again).length, incomplete.airports.length);
});

test('the map shows the routes of the selected airline, or all routes', () => {
  assert.equal(show({}).globe.lines.length, 0);
  assert.equal(show({}, '', true).globe.lines.length, 56);
  assert.equal(show({}, 'lusovia').globe.lines.length, 56);
  assert.equal(show({}, 'amberline', true).globe.lines.length, 0);
});

test('the selected item stays on the map if the filters do not find it', () => {
  const filter = { airlines: { ...NO_MAP_FILTER.airlines, selected: { country: 'GB' } } };
  const { airline, globe } = show(filter, 'lusovia');
  assert.equal(airline?.name, 'Lusovia');
  assert.deepEqual(globe.importantIds?.toSorted(), ['LIS', 'OPO', 'PDL']);
  assert.ok(idsOf(globe.points).includes('LIS'));
  const { airport, globe: other } = show(filter, 'LIS');
  assert.equal(airport?.airlines.length, 2);
  assert.equal(other.selectedId, 'LIS');
  assert.equal(other.target.positions.length, 1);
});

test('an address with a country selects the country, and a different address keeps the filter', () => {
  const filter = { ...NO_MAP_FILTER, needsMoreAirlines: true };
  const airlinesOf = (country: string) => ({
    ...NO_MAP_FILTER.airlines,
    selected: { country },
  });
  const portugal = filterOf(map, 'PT', filter);
  const expected = { airlines: airlinesOf('PT'), countryInAddress: 'PT' };
  assert.deepEqual(portugal, { ...NO_MAP_FILTER, ...expected });
  for (const id of ['', 'LIS', 'lusovia', 'no-item'])
    assert.equal(filterOf(map, id, filter), filter);
  // The address of one item keeps the country. The address of the full map shows all countries again.
  assert.equal(filterOf(map, 'LIS', portugal), portugal);
  assert.equal(filterOf(map, '', portugal), NO_MAP_FILTER);
  // A country that the person selected stays.
  const selected = { ...portugal, airlines: airlinesOf('GB') };
  assert.equal(filterOf(map, '', selected), selected);
  const manual = { ...NO_MAP_FILTER, airlines: airlinesOf('PT') };
  assert.equal(filterOf(map, '', manual), manual);
});

test('the map settings give the number of filters and only the values on the map', () => {
  const filter = {
    ...filterOf(map, 'PT', NO_MAP_FILTER),
    removed: { congestion: ['low'], rating: [] },
  };
  const { number, properties } = describeSettings(open, map, filter);
  assert.equal(number, 2);
  const [congestion, rating] = properties;
  assert.deepEqual(
    congestion?.groups.map(({ label, symbol, isRemoved }) => [label, symbol, isRemoved]),
    [
      ['Low', 'low', true],
      ['Moderate', 'moderate', false],
      ['High', 'high', false],
    ],
  );
  assert.deepEqual(
    rating?.groups.map(({ label, symbol }) => [label, symbol]),
    [
      ['A', null],
      ['B', null],
      ['C', null],
      ['D', null],
    ],
  );
  const number2 = congestion?.groups.reduce((sum, group) => sum + group.number, 0);
  assert.equal(number2, map.airports.length);
  for (const { id } of properties) assert.ok(find(open.register, 'labels', id), id);
});

test('a globe shows only the layers that the table selects on that date', () => {
  assert.deepEqual(firstLayers(open), ['borders', 'airportCodes']);
  const stopped = edit(sampleWorld(), 'tables/layers.json', (table) => {
    rowIn(table, 'borders').endDate = SAMPLE_DATE;
  });
  assert.deepEqual(firstLayers(mapOf(stopped).open), ['airportCodes']);
});

test('the list of airports has the correct sequence and filters', () => {
  const filter = { text: '', selected: {}, removed: {}, sequenceId: 'congestion' };
  const list = (changes: object) => filterAirports(open, airports, { ...filter, ...changes });
  const values = list({}).map(({ congestion }) => congestion ?? -1);
  assert.deepEqual(
    values,
    values.toSorted((a, b) => b - a),
  );
  assert.equal(list({ sequenceId: 'movements' })[0]?.id, 'ATL');
  assert.equal(list({ sequenceId: 'name' })[0]?.label.startsWith('A'), true);
  assert.deepEqual(idsOf(list({ text: 'lusovia', sequenceId: 'movements' })), [
    'LIS',
    'OPO',
    'PDL',
  ]);
  assert.deepEqual(idsOf(list({ selected: { country: 'PT' }, text: 'faro' })), ['FAO']);
  assert.equal(list({ removed: { congestion: ['low', 'moderate', 'high', ''] } }).length, 0);
  assert.ok(choicesOfAirports(open, airports)[0]?.items.some(({ label }) => label === 'Portugal'));
  assert.equal(groupAirports(open, airports, {})[0]?.id, 'congestion');
  for (const { id } of [...AIRPORT_SEQUENCES, ...COUNTRY_SEQUENCES])
    assert.ok(find(open.register, 'labels', id), id);
});

test('the list of countries adds the movements of all its airlines', () => {
  const portugal = countries.find(({ id }) => id === 'PT');
  const movements = portugal?.airlines.map((airline) => airline.movements ?? 0) ?? [];
  assert.equal(portugal?.airlines.length, 2);
  assert.equal(
    portugal?.movements,
    movements.reduce((a, b) => a + b),
  );
  const shares = portugal?.airlines.map(({ share }) => share ?? 0) ?? [];
  assert.ok(Math.abs((portugal?.share ?? 0) - shares.reduce((a, b) => a + b)) < 1e-9);
  // Norway has no data from the real world. Thus, it is last.
  const sorted = filterCountries(open, countries, { text: '', sequenceId: 'share' });
  assert.deepEqual([sorted.at(-1)?.id, sorted.at(-1)?.share], ['NO', null]);
  const found = filterCountries(open, countries, { text: 'thistle', sequenceId: 'name' });
  assert.deepEqual(idsOf(found), ['GB']);
});

test('a source shows near its data only if it has a short credit', () => {
  const files = edit(sampleWorld(), 'world/sources.json', (table) => {
    for (const item of table.rows) item.shortCredit = null;
    rowIn(table, 'xinhua').shortCredit = 'News';
  });
  const { register } = openRegister(files, SAMPLE_DATE);
  const credits = creditsOf(register, ['xinhua', null, 'xinhua', 'wikipedia', 'no-source']);
  assert.deepEqual(
    credits.map(({ label }) => label),
    ['Sources', 'News'],
  );
  assert.deepEqual(idsOf(creditsOf(register, [])), ['credits']);
});

test('the airline page gives the hubs, the routes, and all positions to the globe', () => {
  const globe = describeAirlinePage(open, 'lusovia')?.globe;
  assert.deepEqual(idsOf(globe?.points ?? []), ['LIS', 'OPO', 'PDL']);
  assert.equal(globe?.lines.length, 56);
  assert.equal(globe?.target.positions.length, 3 + 2 * 56);
  assert.equal(describeAirlinePage(open, 'amberline')?.globe.lines.length, 0);
});

test('an airport with a defective row has no symbol, and the map continues', () => {
  const { map } = mapOf(
    edit(sampleWorld(), 'world/airports.json', (table) => {
      rowIn(table, 'LIS').latitude = 'x';
    }),
  );
  const lisbon = map.airports.find(({ id }) => id === 'LIS');
  assert.equal(lisbon?.point, null);
  assert.equal(lisbon?.airlines.length, 2);
  assert.ok(map.airports.filter(({ point }) => point === null).length === 1);
});

test('a letter that stopped continues to have its group', () => {
  const { open, map } = mapOf(
    edit(sampleWorld(), 'tables/letters.json', (table) => {
      for (const letter of table.rows) letter.endDate = '2027-01-01';
    }),
  );
  const ratings = describeSettings(open, map, NO_MAP_FILTER).properties[1]?.groups ?? [];
  assert.equal(
    ratings.reduce((sum, { number }) => sum + number, 0),
    map.airlines.length,
  );
  assert.ok(ratings.every(({ label }) => label !== null));
});

test('an airport gives the sources of its runways and its terminals', () => {
  const addTo = (
    files: ReturnType<typeof sampleWorld>,
    name: string,
    task: (rows: Data[]) => void,
  ) => edit(files, `world/${name}.json`, ({ rows }) => task(rows));
  const withTerminal = addTo(sampleWorld(), 'terminals', (rows) =>
    rows.push(terminal('main', { airportId: 'LIS', sourceId: 'wikipediaChinese' })),
  );
  const withGates = addTo(withTerminal, 'map-gates', (rows) =>
    rows.push(mapGates('main', { sourceId: 'openStreetMap' })),
  );
  const files = addTo(withGates, 'runways', (rows) => {
    for (const item of rows) item.sourceId = 'xinhua';
  });
  const item = listAirports(openRegister(files, SAMPLE_DATE)).find(({ id }) => id === 'LIS');
  for (const id of ['wikipediaChinese', 'openStreetMap', 'xinhua'])
    assert.ok(item?.sourceIds.includes(id), id);
});

test('the map is a source of an airport only if there is no count of its stands', () => {
  const row = { id: 'LIS', label: 'LIS', startDate: '2026-12-15', date: '2026-12-15', stands: 9 };
  const sourcesWith = (endDate: string | null) => {
    const counted = edit(sampleWorld(), 'world/stands.json', ({ rows }) =>
      rows.push({ ...row, endDate, sourceId: 'acl' }),
    );
    const files = edit(counted, 'world/map-stands.json', ({ rows }) =>
      rows.push({ ...row, endDate: null, sourceId: 'openStreetMap' }),
    );
    const item = listAirports(openRegister(files, SAMPLE_DATE)).find(({ id }) => id === 'LIS');
    return item?.sourceIds.filter((id) => id === 'acl' || id === 'openStreetMap');
  };
  assert.deepEqual(sourcesWith(null), ['acl']);
  assert.deepEqual(sourcesWith(SAMPLE_DATE), ['openStreetMap']);
});
