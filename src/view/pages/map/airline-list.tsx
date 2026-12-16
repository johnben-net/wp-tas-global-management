import type { AirlineItem } from '../../../model/airline-item.ts';
import { List } from '../../assemblies/list.tsx';
import { useValues } from '../../assemblies/values.tsx';
import { useDashboard } from '../../dashboard.ts';
import type { BackTarget } from '../../parts/back.tsx';
import { TextField } from '../../parts/field.tsx';
import { ItemPanel } from './item-panel.tsx';

interface AirlineListProps {
  readonly title: string;
  readonly back: BackTarget | undefined;
  /** The address of a different item on the map */
  readonly addressOf: (itemId: string) => string;
  readonly airlines: readonly AirlineItem[];
  /** The number of airlines before the filters */
  readonly total: number;
  readonly text: string;
  readonly onText: (text: string) => void;
}

export function AirlineList(props: AirlineListProps) {
  const { title, back, addressOf, airlines, total, text, onText } = props;
  const { label } = useDashboard();
  const { sign, airlineName, condition, hubs } = useValues();
  return (
    <ItemPanel title={title} back={back}>
      <TextField label={label('findAirline')} value={text} onChange={onText} />
      <List
        id="mapAirlines"
        items={airlines}
        total={total}
        values={{ sign, name: airlineName, condition, hubs }}
        addressOf={({ id }) => addressOf(id)}
      />
    </ItemPanel>
  );
}
