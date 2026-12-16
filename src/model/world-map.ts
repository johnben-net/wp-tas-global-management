// The airlines and the airports on the world map, and the map settings.
import { type AirlineItem, nameOfAirline, profileOf } from './airline-item.ts';
import {
  type AirlineFilter,
  choicesOfAirlines,
  filterAirlines,
  listAirlines,
  NO_AIRLINE_FILTER,
} from './airline-list.ts';
import {
  type AirportItem,
  groupAirports,
  listAirports,
  PROPERTIES_OF_AIRPORTS,
} from './airport-list.ts';
import type { Choice } from './choices.ts';
import { type GlobeData, type GlobeLine, routeLinesOf, targetOf } from './globe-data.ts';
import {
  countryOf,
  type GroupedProperty,
  groupItems,
  isRemoved,
  type Property,
  type Removed,
  ratingOf,
} from './groups.ts';
import { limitOf } from './limits.ts';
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
  /** The smallest number of airlines at an airport if the filter `needsMoreAirlines` applies. */
  readonly sharedAirlines: number;
}

export interface MapFilter {
  readonly airlines: AirlineFilter;
  readonly removed: Removed;
  /** If true, the map shows only the airports with the number `sharedAirlines`, or more. */
  readonly needsMoreAirlines: boolean;
  /** The country that the address selected. Empty if a person selected the country. */
  readonly countryInAddress: string;
}

export const NO_MAP_FILTER: MapFilter = {
  airlines: NO_AIRLINE_FILTER,
  removed: {},
  needsMoreAirlines: false,
  countryInAddress: '',
};

/** The address of the map can select this property. */
const COUNTRY = countryOf().id;

/** To add a property to the map settings, add one item here. The page finds it. */
const PROPERTIES_OF_AIRLINES: readonly Property<MapAirline>[] = [ratingOf()];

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
  return { airlines, airports, sharedAirlines: limitOf(register, 'sharedAirlines')?.value ?? 0 };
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
 * stops when the address contains no item, if the person did not select a different country.
 */
export function filterOf(map: WorldMap, itemId: string, filter: MapFilter): MapFilter {
  if (map.airlines.some(({ country }) => country?.id === itemId)) {
    const airlines = { ...NO_AIRLINE_FILTER, selected: { [COUNTRY]: itemId } };
    return { ...NO_MAP_FILTER, airlines, countryInAddress: itemId };
  }
  const { countryInAddress, airlines } = filter;
  const isFromAddress = countryInAddress !== '' && airlines.selected[COUNTRY] === countryInAddress;
  return itemId === '' && isFromAddress ? NO_MAP_FILTER : filter;
}

/** An airport stays if one of its airlines stays. An airline stays if one of its airports stays. */
function filterMap(map: WorldMap, { airlines, removed, needsMoreAirlines }: MapFilter): WorldMap {
  const found = filterAirlines(map.airlines, airlines).filter(
    (airline) => !isRemoved(PROPERTIES_OF_AIRLINES, removed, airline),
  );
  const ids = new Set(found.map(({ id }) => id));
  const airports = map.airports.filter(
    (airport) =>
      !isRemoved(PROPERTIES_OF_AIRPORTS, removed, airport) &&
      !(needsMoreAirlines && airport.airlines.length < map.sharedAirlines) &&
      airport.airlines.some(({ id }) => ids.has(id)),
  );
  const onMap = new Set(airports.flatMap((airport) => airport.airlines.map(({ id }) => id)));
  return { ...map, airlines: found.filter(({ id }) => onMap.has(id)), airports };
}

export interface MapView {
  /** The airlines that the filters find. */
  readonly airlines: readonly MapAirline[];
  /** The item in the address is an airline, an airport, or none of them. */
  readonly airline: MapAirline | undefined;
  readonly airport: AirportItem | undefined;
  /** The country that the filter selects. */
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
    country: countries.find(({ id }) => id === filter.airlines.selected[COUNTRY]),
    globe: {
      points,
      lines: airline?.lines ?? routes,
      target: targetOf(
        [itemId, ...Object.values(filter.airlines.selected)].join(' '),
        points.filter(({ id }) => selectedIds?.includes(id) ?? true),
        airline?.lines ?? [],
      ),
      importantIds: hubIds,
      selectedId: airport?.id ?? null,
    },
  };
}

export interface MapSettings {
  readonly choices: readonly Choice[];
  readonly properties: readonly GroupedProperty[];
  /** The number of filters that apply. This does not include the text. */
  readonly number: number;
}

/** The values that a person can select or remove. */
export function describeSettings(
  open: OpenRegister,
  map: WorldMap,
  { airlines, removed, needsMoreAirlines }: MapFilter,
): MapSettings {
  const isUsed = (value: { readonly length: number }) => value.length > 0;
  return {
    choices: choicesOfAirlines(open, map.airlines),
    properties: [
      ...groupAirports(open, map.airports, removed),
      ...PROPERTIES_OF_AIRLINES.map((property) =>
        groupItems(open, property, map.airlines, removed),
      ),
    ],
    number:
      Object.values(airlines.selected).filter(isUsed).length +
      Object.values(removed).filter(isUsed).length +
      Number(needsMoreAirlines),
  };
}
