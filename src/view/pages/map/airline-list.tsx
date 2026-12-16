import type { AirlineItem } from '../../../model/airline-list.ts';
import { useDashboard } from '../../dashboard.ts';
import { TextField } from '../../parts/field.tsx';
import { Panel } from '../../parts/panel.tsx';
import { Condition, Sign } from '../../parts/sign.tsx';
import { Stack } from '../../parts/stack.tsx';
import { type Column, Table } from '../../parts/table.tsx';

interface AirlineListProps {
  readonly airlines: readonly AirlineItem[];
  /** True if the register has no airlines. */
  readonly isEmpty: boolean;
  readonly text: string;
  readonly onText: (text: string) => void;
}

export function AirlineList({ airlines, isEmpty, text, onText }: AirlineListProps) {
  const { label, addressOf } = useDashboard();
  const columns: readonly Column<AirlineItem>[] = [
    {
      id: 'sign',
      label: label('rating'),
      type: 'symbol',
      onNarrow: 'start',
      show: ({ sign }) => <Sign sign={sign} />,
    },
    {
      id: 'name',
      label: label('airline'),
      type: 'name',
      onNarrow: 'main',
      show: ({ name }) => name,
    },
    {
      id: 'condition',
      label: label('condition'),
      type: 'code',
      onNarrow: 'line',
      show: ({ sign }) => (sign.condition === 'correct' ? null : <Condition sign={sign} />),
    },
    {
      id: 'hubs',
      label: label('hubs'),
      type: 'rest',
      onNarrow: 'line',
      show: ({ hubs }) => hubs.map(({ id }) => id).join(' '),
    },
  ];
  return (
    <Panel title={label('airlines')} hasScroll>
      <Stack isSmall>
        <TextField label={label('findAirline')} value={text} onChange={onText} />
        <Table
          columns={columns}
          items={airlines}
          empty={label(isEmpty ? 'emptyRegister' : 'noAirlines')}
          narrow="always"
          addressOf={({ id }) => addressOf('map', id)}
        />
      </Stack>
    </Panel>
  );
}
