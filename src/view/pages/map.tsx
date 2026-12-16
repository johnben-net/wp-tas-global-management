// The world map: a globe with all hubs, the airlines, and the map settings.
// The address can contain the identifier of an airline, an airport, or a country.
import { useEffect, useMemo, useState } from 'react';
import { levelsOn } from '../../model/names.ts';
import {
  describeSettings,
  filterOf,
  NO_MAP_FILTER,
  readWorldMap,
  showMap,
} from '../../model/world-map.ts';
import { type PageProps, useDashboard } from '../dashboard.ts';
import { Globe } from '../parts/globe/globe.tsx';
import { Key } from '../parts/key.tsx';
import { Legend } from '../parts/legend.tsx';
import { Stack } from '../parts/stack.tsx';
import { Title } from '../parts/title.tsx';
import { useTexts } from '../texts.ts';
import { AirlineDetails } from './map/airline-details.tsx';
import { AirlineList } from './map/airline-list.tsx';
import { AirportDetails } from './map/airport-details.tsx';
import { FIRST_LAYERS, Settings } from './map/settings.tsx';

export function Page({ title, itemId }: PageProps) {
  const { open, label, readLand, openPage } = useDashboard();
  const texts = useTexts();
  const map = useMemo(() => readWorldMap(open), [open]);
  const [isOpen, setOpen] = useState(false);
  const [layers, setLayers] = useState(FIRST_LAYERS);
  const [filter, setFilter] = useState(() => filterOf(map, itemId, NO_MAP_FILTER));
  // The address can change while the page is open.
  useEffect(() => setFilter((previous) => filterOf(map, itemId, previous)), [map, itemId]);
  const settings = describeSettings(open, map, filter);
  const view = showMap(map, filter, itemId, layers.includes('routes'));
  const { airlines, airline, airport } = view;

  return (
    <Stack isFull>
      <Title
        text={label(airlines.length === 1 ? 'oneAirline' : 'numberOfAirlines', {
          number: texts.number(airlines.length),
        })}
      >
        {title}
      </Title>
      <Globe
        isFull
        label={label('globe')}
        larger={label('larger')}
        smaller={label('smaller')}
        readLand={readLand}
        data={view.globe}
        showsBorders={layers.includes('borders')}
        showsNames={layers.includes('airportCodes')}
        onSelect={(id) => openPage('map', id)}
        keys={
          <Key isOpen={isOpen} onSelect={() => setOpen(!isOpen)}>
            {[label('mapSettings'), settings.number || ''].join(' ').trim()}
          </Key>
        }
        start={
          (airline && <AirlineDetails airline={airline} />) ??
          (airport && <AirportDetails airport={airport} />) ?? (
            <AirlineList
              airlines={airlines}
              isEmpty={map.airlines.length === 0}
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
              layers={layers}
              onLayers={setLayers}
            />
          )
        }
        legend={<Legend items={levelsOn(open.register, open.results.date)} />}
      />
    </Stack>
  );
}
