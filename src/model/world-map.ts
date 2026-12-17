// The airlines and the airports on the world map.
import { type AirlineItem, nameOfAirline, profileOf } from './airline-item.ts';
import { filterAirlines, listAirlines, NO_AIRLINE_FILTER } from './airline-list.ts';
import { type AirportItem, listAirports } from './airport-list.ts';
import { type GlobeData, type GlobeLine, routeLinesOf, targetOf } from './globe-data.ts';
import { countryOf } from './groups.ts';
import type { LevelMark, Named } from './names.ts';
import { find } from './register.ts';
import type { OpenRegister } from './results.ts';

/** A hub of one airline, with the movements of only this airline. */
export interface MapHub extends Named {
  readonly level: LevelMark | null;
  readonly movements: number | null;
}

export interface MapAirline extends AirlineItem {
  readonly airports: readonly MapHub[];
  readonly lines: readonly GlobeLine[];
}

export interface WorldMap {
  /** The airlines that are in the shares of an airport. */
  readonly airlines: readonly MapAirline[];
  readonly airports: readonly AirportItem[];
}

export interface MapFilter {
  /** The text that a person writes to find an airline. */
  readonly text: string;
  /** The country that the address selected. Empty for all countries. */
  readonly countryId: string;
}

export const NO_MAP_FILTER: MapFilter = { text: '', countryId: '' };

/** The address of the map can select this property. */
const COUNTRY = countryOf().id;

export function readWorldMap(open: OpenRegister): WorldMap {
  const { register, results } = open;
  const airports = listAirports(open);
  const ids = new Set(airports.flatMap(({ airlines }) => airlines.map(({ id }) => id)));
  const airlines = listAirlines(open)
    .filter(({ id }) => ids.has(id))
    .map((airline) => {
      const result = results.airlines.get(airline.id);
      const profile = result && profileOf(result);
      const submission = profile ? find(register, 'submissions', profile.submissionId) : undefined;
      const hubs = airports.flatMap(({ id, label, level, airlines }) =>
        airlines
          .filter((share) => share.id === airline.id)
          .map(({ movements }) => ({ id, label, level, movements })),
      );
      return { ...airline, airports: hubs, lines: routeLinesOf(register, submission) };
    });
  return { airlines, airports };
}

/** The name of an airline or a country, or the code of an airport. */
export function nameOfMapItem(open: OpenRegister, id: string): string | undefined {
  const { register } = open;
  return (
    nameOfAirline(open, id) ??
    find(register, 'airports', id)?.id ??
    find(register, 'countries', id)?.label
  );
}

/**
 * The address of the map can contain the identifier of a country. Then, only this filter applies. It
 * stops when the address contains no item.
 */
export function filterOf(map: WorldMap, itemId: string, filter: MapFilter): MapFilter {
  if (map.airlines.some(({ country }) => country?.id === itemId)) {
    return { ...NO_MAP_FILTER, countryId: itemId };
  }
  return itemId === '' && filter.countryId !== '' ? NO_MAP_FILTER : filter;
}

/** An airport stays if one of its airlines stays. */
function filterMap(map: WorldMap, { text, countryId }: MapFilter): WorldMap {
  const selected = { [COUNTRY]: countryId };
  const airlines = filterAirlines(map.airlines, { ...NO_AIRLINE_FILTER, text, selected });
  const ids = new Set(airlines.map(({ id }) => id));
  const airports = map.airports.filter((airport) => airport.airlines.some(({ id }) => ids.has(id)));
  return { airlines, airports };
}

export interface MapView {
  /** The airlines that the filters find. */
  readonly airlines: readonly MapAirline[];
  /** The item in the address is an airline, an airport, or none of them. */
  readonly airline: MapAirline | undefined;
  readonly airport: AirportItem | undefined;
  /** The country that the address selected. */
  readonly country: Named | undefined;
  readonly globe: GlobeData;
}

/** Gives the items that the map shows. The selected item stays, also if the filters do not find it. */
export function showMap(
  map: WorldMap,
  filter: MapFilter,
  itemId: string,
  showsRoutes: boolean,
): MapView {
  const shown = filterMap(map, filter);
  const airline = map.airlines.find(({ id }) => id === itemId);
  const airport = map.airports.find(({ id }) => id === itemId);
  const countries = map.airlines.flatMap(({ country }) => country ?? []);
  const hubIds = airline?.airports.map(({ id }) => id) ?? null;
  const selectedIds = airport ? [airport.id] : hubIds;
  const ids = new Set([...shown.airports.map(({ id }) => id), ...(selectedIds ?? [])]);
  const points = map.airports.flatMap(({ id, point }) => (point && ids.has(id) ? point : []));
  const routes = showsRoutes ? shown.airlines.flatMap(({ lines }) => lines) : [];
  return {
    airlines: shown.airlines,
    airline,
    airport,
    country: countries.find(({ id }) => id === filter.countryId),
    globe: {
      points,
      lines: airline?.lines ?? routes,
      target: targetOf(
        [itemId, filter.countryId].join(' '),
        points.filter(({ id }) => selectedIds?.includes(id) ?? true),
        airline?.lines ?? [],
      ),
      importantIds: hubIds,
      selectedId: airport?.id ?? null,
    },
  };
}
