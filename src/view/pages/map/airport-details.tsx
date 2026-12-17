import { useMemo } from 'react';
import { describeAirport } from '../../../model/airport-details.ts';
import type { AirportItem } from '../../../model/airport-list.ts';
import { useFacts } from '../../assemblies/facts.ts';
import { List } from '../../assemblies/list.tsx';
import { Sources } from '../../assemblies/sources.tsx';
import { useValues } from '../../assemblies/values.tsx';
import { useDashboard } from '../../dashboard.ts';
import type { BackTarget } from '../../parts/back.tsx';
import { Congestion } from '../../parts/congestion.tsx';
import { Facts } from '../../parts/facts.tsx';
import { endOf } from '../../parts/meter.tsx';
import { AirportRunways } from './airport-runways.tsx';
import { AirportTerminals } from './airport-terminals.tsx';
import { ItemPanel } from './item-panel.tsx';

interface AirportDetailsProps {
  readonly airport: AirportItem;
  readonly back: BackTarget | undefined;
  /** The address of a different item on the map */
  readonly addressOf: (itemId: string) => string;
}

export function AirportDetails({ airport, back, addressOf }: AirportDetailsProps) {
  const { open, label, texts } = useDashboard();
  const details = useMemo(() => describeAirport(open, airport.id), [open, airport.id]);
  const { name, sign, country, movements, realMovements, capacity, share } = useValues();
  const facts = useFacts('airportOnMap', airport, {
    movements,
    realMovements,
    capacity,
    runwaysAtOneTime: ({ runwaysAtOneTime }) => texts.number(runwaysAtOneTime),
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
      <AirportRunways runways={details.runways} drawing={details.drawing} />
      <AirportTerminals terminals={details.terminals} />
      <Sources items={[airport]} />
    </ItemPanel>
  );
}
