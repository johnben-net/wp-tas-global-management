// The airlines and the airports on the world map, and the map settings.
import {
  type AirlineFilter,
  type AirlineItem,
  choicesOfAirlines,
  filterAirlines,
  listAirlines,
  NO_AIRLINE_FILTER,
  profileOf,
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
  type GroupedProperty,
  groupItems,
  isRemoved,
  type Property,
  type Removed,
  ratingOf,
} from './groups.ts';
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
  readonly airlines: AirlineFilter;
  readonly removed: Removed;
  /** If true, the map shows only the airports with 2 or more airlines. */
  readonly needsMoreAirlines: boolean;
}

export const NO_MAP_FILTER: MapFilter = {
  airlines: NO_AIRLINE_FILTER,
  removed: {},
  needsMoreAirlines: false,
};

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
  return { airlines, airports };
}

/** The address of the map can contain the identifier of a country. Then, only this filter applies. */
export function filterOf(map: WorldMap, itemId: string, filter: MapFilter): MapFilter {
  const isCountry = map.airlines.some(({ country }) => country?.id === itemId);
  if (!isCountry) return filter;
  return { ...NO_MAP_FILTER, airlines: { ...NO_AIRLINE_FILTER, selected: { country: itemId } } };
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
      !(needsMoreAirlines && airport.airlines.length < 2) &&
      airport.airlines.some(({ id }) => ids.has(id)),
  );
  const onMap = new Set(airports.flatMap((airport) => airport.airlines.map(({ id }) => id)));
  return { airlines: found.filter(({ id }) => onMap.has(id)), airports };
}

export interface MapView {
  /** The airlines that the filters find. */
  readonly airlines: readonly MapAirline[];
  /** The item in the address is an airline, an airport, or none of them. */
  readonly airline: MapAirline | undefined;
  readonly airport: AirportItem | undefined;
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
  const hubIds = airline?.airports.map(({ id }) => id) ?? null;
  const selectedIds = airport ? [airport.id] : hubIds;
  const ids = new Set([...shown.airports.map(({ id }) => id), ...(selectedIds ?? [])]);
  const points = map.airports.flatMap(({ id, point }) => (point && ids.has(id) ? point : []));
  const routes = showsRoutes ? shown.airlines.flatMap(({ lines }) => lines) : [];
  return {
    airlines: shown.airlines,
    airline,
    airport,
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
