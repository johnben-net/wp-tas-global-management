import type { ReactNode } from 'react';
import type { MapAirline } from '../../../model/world-map.ts';
import { useFacts } from '../../assemblies/facts.ts';
import { List } from '../../assemblies/list.tsx';
import { useValues } from '../../assemblies/values.tsx';
import { useDashboard } from '../../dashboard.ts';
import type { BackTarget } from '../../parts/back.tsx';
import { Facts } from '../../parts/facts.tsx';
import { Key } from '../../parts/key.tsx';
import { Level } from '../../parts/level.tsx';
import { LargeSign } from '../../parts/sign.tsx';
import { ItemPanel } from './item-panel.tsx';

interface AirlineDetailsProps {
  readonly airline: MapAirline;
  readonly back: BackTarget | undefined;
  /** The address of a different item on the map */
  readonly addressOf: (itemId: string) => string;
}

export function AirlineDetails({ airline, back, addressOf }: AirlineDetailsProps) {
  const { label, addressOf: addressOfItem } = useDashboard();
  const { country, playerLink, tier, fleetSize, routes, airport, movements } = useValues();
  const facts = useFacts<MapAirline, ReactNode>('airlineOnMap', airline, {
    country,
    playerLink,
    tier,
    fleetSize,
    routes,
  });
  const address = addressOfItem('airlines', airline.id);
  return (
    <ItemPanel title={airline.name} back={back}>
      <LargeSign sign={airline.sign} />
      <Facts items={facts} />
      <List
        id="hubsOnMap"
        items={airline.airports}
        values={{
          level: ({ level }) => (
            <Level as={level?.function ?? 'notGiven'} label={level?.label ?? label('notGiven')} />
          ),
          airport,
          movements,
        }}
        addressOf={({ id }) => addressOf(id)}
      />
      {airline.lines.length === 0 && <p>{label('noRouteList')}</p>}
      {address !== undefined && (
        <div>
          <Key address={address}>{label('openAirline')}</Key>
        </div>
      )}
    </ItemPanel>
  );
}
