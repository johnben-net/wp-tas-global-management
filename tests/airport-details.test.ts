// The runways, the terminals, and the gates that the map shows for one airport.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { describeAirport } from '../src/model/airport-details.ts';
import { countGates, gatesOf } from '../src/model/gates.ts';
import { readCorrectRegister } from '../src/model/register-checks.ts';
import { openRegister } from '../src/model/results.ts';
import { drawRunways } from '../src/model/runway-drawing.ts';
import { numberOfGatesAt } from '../src/model/terminals.ts';
import type { Runway } from '../src/model/types.ts';
import type { Box } from '../src/view/parts/boxes.ts';
import { fitLines, type Line, placeNames } from '../src/view/parts/drawing/place-names.ts';
import { type Data, edit, mapGates, runway, sampleFiles, terminal } from './sample.ts';

function detailsWith(
  terminals: readonly Data[],
  runways: readonly Data[] = [runway({})],
  gatesOfMap: readonly Data[] = [],
) {
  const withTerminals = edit(sampleFiles(), 'world/terminals.json', (t) => (t.rows = terminals));
  const withGates = edit(withTerminals, 'world/map-gates.json', (t) => (t.rows = gatesOfMap));
  const files = edit(withGates, 'world/runways.json', (t) => (t.rows[0].runways = runways));
  const open = openRegister(files, '2027-01-01');
  assert.deepEqual(open.results.problems, []);
  return describeAirport(open, 'UBN');
}

test('each terminal is immediately before its parts, and the names are in sequence', () => {
  const { terminals } = detailsWith([
    terminal('pierB', { label: 'Pier B', terminalId: 'two' }),
    terminal('two', { label: 'Terminal 2' }),
    terminal('ten', { label: 'Terminal 10' }),
    terminal('pierA', { label: 'Pier A', terminalId: 'two' }),
    terminal('other', { label: 'Terminal 1', airportId: 'PEK' }),
    terminal('previous', { label: 'Terminal 1', endDate: '2027-01-01' }),
  ]);
  assert.deepEqual(
    terminals.map(({ label, terminal: name }) => [label, name]),
    [
      ['Terminal 2', null],
      ['Pier A', 'Terminal 2'],
      ['Pier B', 'Terminal 2'],
      ['Terminal 10', null],
    ],
  );
});

test('the list tells one time that the gates of a terminal are missing', () => {
  const gates = [{ first: 'A1', last: 'A6' }];
  const missingIn = (terminals: readonly Data[]) =>
    detailsWith(terminals)
      .terminals.filter(({ isWithoutData }) => isWithoutData)
      .map(({ id }) => id);
  const parts = [terminal('a', { terminalId: 'main' }), terminal('b', { terminalId: 'main' })];
  assert.deepEqual(missingIn([terminal('main'), ...parts]), ['main']);
  assert.deepEqual(missingIn([terminal('main', { numberOfGates: 58 }), ...parts]), []);
  const [, second = {}] = parts;
  const first = terminal('a', { terminalId: 'main', gates });
  assert.deepEqual(missingIn([terminal('main'), first, second]), ['b']);
  // The number of the terminal does not tell a person where the gates are.
  assert.deepEqual(missingIn([terminal('main', { numberOfGates: 58 }), first, second]), ['b']);
});

test('the table of OpenStreetMap also gives the gates of a terminal', () => {
  const rows = [terminal('main'), terminal('pier', { terminalId: 'main' })];
  const gates = [{ first: 'C01', last: 'C09' }];
  const gatesWith = (changes: Data) =>
    detailsWith(rows, undefined, [mapGates('pier', { gates, ...changes })]).terminals.map(
      (item) => [item.id, item.gates, item.isWithoutData],
    );
  assert.deepEqual(gatesWith({}), [
    ['main', [], false],
    ['pier', gates, false],
  ]);
  // The gates stopped before this date.
  assert.deepEqual(gatesWith({ endDate: '2027-01-01' }), [
    ['main', [], true],
    ['pier', [], false],
  ]);
});

test('the runways keep the data of the table, and a missing surface stays empty', () => {
  const { runways } = detailsWith([], [runway({}), runway({ start: '18', surfaceId: null })]);
  assert.deepEqual(
    runways.map(({ start, length, surface }) => [start, length, surface?.label]),
    [
      ['09', 3000, 'asphalt'],
      ['18', 3000, undefined],
    ],
  );
});

test('a group contains each of its gates', () => {
  assert.deepEqual(gatesOf({ first: 'A9', last: 'A11' }), ['A9', 'A10', 'A11']);
  assert.deepEqual(gatesOf({ first: 'C08', last: 'C10' }), ['C08', 'C09', 'C10']);
  assert.deepEqual(gatesOf({ first: '49A', last: '49C' }), ['49A', '49B', '49C']);
  assert.deepEqual(gatesOf({ first: '15', last: '15' }), ['15']);
  const defective = ['A11 A9', 'A1 B2', '49A 50B', '49 49B'].map((group) => group.split(' '));
  for (const [first = '', last = ''] of defective)
    assert.deepEqual(gatesOf({ first, last }), [], `${first} ${last}`);
});

const asRunway = (changes: Data) => runway({ latitude: 0, longitude: 0, ...changes }) as Runway;

test('the north is at the top of the drawing, and the first name is at the start of the runway', () => {
  const drawing = drawRunways([asRunway({ start: '36', end: '18', direction: 0 })]);
  const [[start, end] = []] = drawing?.lines ?? [];
  assert.equal(Math.round(drawing?.height ?? 0), 3000);
  assert.equal(Math.round(drawing?.width ?? 1), 0);
  // An aircraft on runway 36 moves to the north. Thus, it starts at the bottom.
  assert.deepEqual([start?.name, Math.round(start?.y ?? 0)], ['36', 3000]);
  assert.deepEqual([end?.name, Math.round(end?.y ?? 1)], ['18', 0]);
});

test('the distances in the drawing are the same as at the airport', () => {
  // 1 kilometer to the north and 2 kilometers to the east, far from the equator and the meridian 0
  const metersInLongitude = 111_320 * Math.cos((53 * Math.PI) / 180);
  const at = (start: string, east: number, north: number) =>
    asRunway({
      start,
      latitude: 53 + north / 111_320,
      longitude: -113 + east / metersInLongitude,
    });
  const drawing = drawRunways([at('08L', 0, 0), at('08R', 2000, 1000)]);
  const [[first] = [], [second] = []] = drawing?.lines ?? [];
  assert.ok(first && second);
  assert.equal(Math.round(second.x - first.x), 2000);
  assert.equal(Math.round(second.y - first.y), -1000);
  assert.equal(Math.round(drawing?.width ?? 0), 5000);
  // The airport can be on the 2 sides of the meridian 180.
  const sides = [asRunway({ longitude: 179.999 }), asRunway({ start: '18', longitude: -179.999 })];
  assert.ok((drawRunways(sides)?.width ?? 0) < 4000);
});

test('there is no drawing if the position or the length of one runway is missing', () => {
  const complete = asRunway({});
  assert.equal(drawRunways([]), null);
  assert.equal(drawRunways([complete, { ...complete, latitude: null, longitude: null }]), null);
  assert.equal(drawRunways([complete, { ...complete, length: null }]), null);
});

const AREA: Box = { left: 40, top: 20, right: 280, bottom: 170 };
const FRAME = { width: 320, height: 190 };
const NAME = { width: 30, height: 20 };

test('the drawing is in the center of its area, and its shape does not change', () => {
  const lines: Line[] = [
    [
      { x: 0, y: 0 },
      { x: 0, y: 3000 },
    ],
    [
      { x: 1000, y: 0 },
      { x: 1000, y: 1500 },
    ],
  ];
  assert.deepEqual(fitLines(lines, { width: 1000, height: 3000 }, AREA), [
    [
      { x: 135, y: 20 },
      { x: 135, y: 170 },
    ],
    [
      { x: 185, y: 20 },
      { x: 185, y: 95 },
    ],
  ]);
});

test('each name is nearer to its end than to the other end', () => {
  const lines: Line[] = [
    [
      { x: 60, y: 40 },
      { x: 260, y: 150 },
    ],
  ];
  const [start, end] = placeNames(lines, [NAME, NAME], FRAME);
  assert.ok(start && end);
  assert.ok(start.x < 60 && start.y < 40, `${start.x} ${start.y}`);
  assert.ok(end.x >= 230 && end.y >= 130, `${end.x} ${end.y}`);
});

test('no name is above a line or a different name', () => {
  // 3 near runways with the same direction, and one across them
  const lines: Line[] = [100, 112, 124].map((x) => [
    { x, y: 30 },
    { x, y: 160 },
  ]);
  lines.push([
    { x: 60, y: 90 },
    { x: 200, y: 100 },
  ]);
  const corners = placeNames(
    lines,
    lines.flatMap(() => [NAME, NAME]),
    FRAME,
  );
  assert.equal(corners.length, 8);
  const boxes = corners.flatMap((corner) =>
    corner === null
      ? []
      : [
          {
            left: corner.x,
            top: corner.y,
            right: corner.x + NAME.width,
            bottom: corner.y + NAME.height,
          },
        ],
  );
  assert.ok(boxes.length > 5, `${boxes.length}`);
  for (const [index, a] of boxes.entries()) {
    assert.ok(a.left >= 0 && a.top >= 0 && a.right <= FRAME.width && a.bottom <= FRAME.height);
    for (const b of boxes.slice(index + 1))
      assert.ok(a.left >= b.right || b.left >= a.right || a.top >= b.bottom || b.top >= a.bottom);
    for (const [start, end] of lines.slice(0, 3))
      assert.ok(
        a.left >= start.x || a.right <= start.x || a.top >= end.y || a.bottom <= start.y,
        `${index}`,
      );
  }
});

test('a name without free space has no location', () => {
  const line: Line = [
    { x: 10, y: 10 },
    { x: 20, y: 10 },
  ];
  assert.deepEqual(placeNames([line], [NAME, NAME], { width: 30, height: 20 }), [null, null]);
});

test('two doors with the same number are one gate', () => {
  const groups = [
    { first: 'C48A', last: 'C48C' },
    { first: 'C48', last: 'C50' },
    { first: 'D48', last: 'D48' },
  ];
  assert.equal(countGates(groups), 4);
});

test('the number of gates at the airport contains the gates of all parts', () => {
  const gates = (last: string) => [{ first: 'A1', last }];
  const gatesAt = (terminals: readonly Data[], gatesOfMap: readonly Data[] = []) => {
    const withTerminals = edit(sampleFiles(), 'world/terminals.json', (t) => (t.rows = terminals));
    const files = edit(withTerminals, 'world/map-gates.json', (t) => (t.rows = gatesOfMap));
    return numberOfGatesAt(readCorrectRegister(files).register, 'UBN', '2027-01-01');
  };
  const pier = terminal('pier', { terminalId: 'main', gates: gates('A6') });
  assert.equal(gatesAt([]), null);
  assert.equal(gatesAt([terminal('main')]), null);
  assert.equal(gatesAt([terminal('main'), pier]), 6);
  assert.equal(gatesAt([terminal('main'), pier, terminal('two', { numberOfGates: 5 })]), 11);
  // The source gives the number for the terminal with its parts.
  assert.equal(gatesAt([terminal('main', { numberOfGates: 9 }), pier]), 9);
  assert.equal(gatesAt([terminal('main')], [mapGates('main', { gates: gates('A4') })]), 4);
  assert.equal(gatesAt([terminal('other', { airportId: 'PEK', numberOfGates: 9 })]), null);
});
