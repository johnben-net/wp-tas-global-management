import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flightsOf } from '../src/model/flights.ts';

test('with one hub, each movement is one flight', () => {
  assert.equal(flightsOf({ movements: 100, hubs: 1, routes: 20 }, 2), 100);
  assert.equal(flightsOf({ movements: 100, hubs: 1, routes: null }, null), 100);
});

test('a flight between 2 hubs counts only 1 time', () => {
  // 10 routes between 5 hubs, with 2 times the usual flights, are 20 of 100 average routes.
  assert.equal(flightsOf({ movements: 120, hubs: 5, routes: 100 }, 2), 100);
});

test('the flights are not less than half of the movements', () => {
  assert.equal(flightsOf({ movements: 100, hubs: 5, routes: 3 }, 2), 50);
});

test('if a value is missing, the number of flights is not known', () => {
  assert.equal(flightsOf({ movements: null, hubs: 1, routes: 20 }, 2), null);
  assert.equal(flightsOf({ movements: 100, hubs: 2, routes: null }, 2), null);
  assert.equal(flightsOf({ movements: 100, hubs: 2, routes: 0 }, 2), null);
  assert.equal(flightsOf({ movements: 100, hubs: 2, routes: 20 }, null), null);
});
