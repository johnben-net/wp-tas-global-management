import type { AirportItem } from '../../../model/airport-list.ts';
import { useFacts } from '../../assemblies/facts.ts';
import { List } from '../../assemblies/list.tsx';
import { useValues } from '../../assemblies/values.tsx';
import { useDashboard } from '../../dashboard.ts';
import type { BackTarget } from '../../parts/back.tsx';
import { Congestion } from '../../parts/congestion.tsx';
import { Facts } from '../../parts/facts.tsx';
import { endOf } from '../../parts/meter.tsx';
import { ItemPanel } from './item-panel.tsx';

interface AirportDetailsProps {
  readonly airport: AirportItem;
  readonly back: BackTarget | undefined;
  /** The address of a different item on the map */
  readonly addressOf: (itemId: string) => string;
}

export function AirportDetails({ airport, back, addressOf }: AirportDetailsProps) {
  const { label, texts } = useDashboard();
  const { name, sign, country, movements, realMovements, capacity, share } = useValues();
  const facts = useFacts('airportOnMap', airport, {
    movements,
    realMovements,
    capacity,
    runways: ({ runways }) => texts.number(runways),
    stands: ({ stands }) => texts.number(stands),
    basis: ({ basis }) => basis && label(basis),
    fairShare: ({ fairShare }) => (fairShare ? texts.number(fairShare) : null),
  });
  return (
    <ItemPanel title={airport.id} back={back}>
      <div>
        <p>{airport.label}</p>
        <p>{country(airport)}</p>
      </div>
      <Facts items={facts} />
      <Congestion item={airport} end={endOf([airport.congestion])} percent={texts.percent} />
      <List
        id="airlinesAtAirport"
        items={airport.airlines}
        values={{ sign, name, share, movements }}
        addressOf={({ id }) => addressOf(id)}
      />
    </ItemPanel>
  );
}
