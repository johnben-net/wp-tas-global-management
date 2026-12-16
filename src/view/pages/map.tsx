// The world map: a globe with all hubs, the airlines, and the map settings.
// The address can contain the identifier of an airline, an airport, or a country.
import { useEffect, useMemo, useState } from 'react';
import { firstLayers } from '../../model/globe-data.ts';
import { rowsInSequence } from '../../model/register.ts';
import {
  describeSettings,
  filterOf,
  NO_MAP_FILTER,
  nameOfMapItem,
  readWorldMap,
  showMap,
} from '../../model/world-map.ts';
import { RegisterGlobe } from '../assemblies/register-globe.tsx';
import { type PageProps, useDashboard } from '../dashboard.ts';
import { Key } from '../parts/key.tsx';
import { Stack } from '../parts/stack.tsx';
import { Title } from '../parts/title.tsx';
import { AirlineDetails } from './map/airline-details.tsx';
import { AirlineList } from './map/airline-list.tsx';
import { AirportDetails } from './map/airport-details.tsx';
import { Settings } from './map/settings.tsx';

export const nameOfItem = nameOfMapItem;

export function Page({ title, itemId, back, thisPage }: PageProps) {
  const { open, label, texts } = useDashboard();
  const map = useMemo(() => readWorldMap(open), [open]);
  const [isOpen, setOpen] = useState(false);
  const layers = rowsInSequence(open.register, 'layers', open.results.date);
  const [shownLayers, setShownLayers] = useState(() => firstLayers(open));
  const [filter, setFilter] = useState(() => filterOf(map, itemId, NO_MAP_FILTER));
  // The address can change while the page is open.
  useEffect(() => setFilter((previous) => filterOf(map, itemId, previous)), [map, itemId]);
  const settings = describeSettings(open, map, filter);
  const view = showMap(map, filter, itemId, shownLayers.includes('routes'));
  const { airlines, airline, airport, country } = view;

  return (
    <Stack isFull>
      <Title text={texts.numberOf(airlines.length, 'oneAirline', 'numberOfAirlines')}>
        {title}
      </Title>
      <RegisterGlobe
        isFull
        data={view.globe}
        layers={shownLayers}
        onSelect={thisPage.open}
        keys={
          <Key isOpen={isOpen} onSelect={() => setOpen(!isOpen)}>
            {settings.number === 0
              ? label('mapSettings')
              : label('mapSettingsWithNumber', { number: texts.number(settings.number) })}
          </Key>
        }
        start={
          (airline && (
            <AirlineDetails airline={airline} back={back} addressOf={thisPage.addressOf} />
          )) ??
          (airport && (
            <AirportDetails airport={airport} back={back} addressOf={thisPage.addressOf} />
          )) ?? (
            <AirlineList
              title={country?.label ?? label('airlines')}
              back={back}
              addressOf={thisPage.addressOf}
              airlines={airlines}
              total={map.airlines.length}
              text={filter.airlines.text}
              onText={(text) => setFilter({ ...filter, airlines: { ...filter.airlines, text } })}
            />
          )
        }
        end={
          isOpen && (
            <Settings
              settings={settings}
              filter={filter}
              onFilter={setFilter}
              sharedAirlines={texts.number(map.sharedAirlines)}
              layers={layers}
              shownLayers={shownLayers}
              onLayers={setShownLayers}
            />
          )
        }
      />
    </Stack>
  );
}
