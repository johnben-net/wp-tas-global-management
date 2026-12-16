import type { AirportItem } from '../../../model/airport-list.ts';
import type { ShareItem } from '../../../model/shares.ts';
import { useDashboard } from '../../dashboard.ts';
import { Congestion } from '../../parts/congestion.tsx';
import { Facts } from '../../parts/facts.tsx';
import { Key } from '../../parts/key.tsx';
import { endOf } from '../../parts/meter.tsx';
import { Panel } from '../../parts/panel.tsx';
import { Sign } from '../../parts/sign.tsx';
import { Stack } from '../../parts/stack.tsx';
import { type Column, Table } from '../../parts/table.tsx';
import { useTexts } from '../../texts.ts';

export function AirportDetails({ airport }: { readonly airport: AirportItem }) {
  const { label, addressOf } = useDashboard();
  const texts = useTexts();
  const { id, label: name, country, movements, congestion } = airport;
  const { dailyMovements, dailyCapacity, basis, fairShare } = airport;
  const columns: readonly Column<ShareItem>[] = [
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
      show: (airline) => airline.label,
    },
    {
      id: 'share',
      label: label('share'),
      type: 'percent',
      onNarrow: 'part',
      needsLabel: true,
      show: ({ share }) => texts.percent(share),
    },
    {
      id: 'movements',
      label: label('movements'),
      type: 'number',
      onNarrow: 'part',
      needsLabel: true,
      show: (airline) => texts.number(airline.movements),
    },
  ];
  return (
    <Panel title={id} hasScroll>
      <Stack isSmall>
        <div>
          <Key address={addressOf('map')} isBack>
            {label('airlines')}
          </Key>
        </div>
        <div>
          <p>{name}</p>
          <p>{country?.label ?? label('notGiven')}</p>
        </div>
        <Facts
          items={[
            { label: label('movements'), value: texts.number(movements) },
            { label: label('realMovements'), value: texts.number(dailyMovements) },
            { label: label('dailyCapacity'), value: texts.number(dailyCapacity) },
            ...(basis ? [{ label: label('basis'), value: label(basis) }] : []),
            ...(fairShare ? [{ label: label('fairShare'), value: texts.number(fairShare) }] : []),
          ]}
        />
        <Congestion item={airport} end={endOf([congestion])} percent={texts.percent} />
        <Table
          columns={columns}
          items={airport.airlines}
          empty={label('notGiven')}
          narrow="always"
          addressOf={(airline) => addressOf('map', airline.id)}
        />
      </Stack>
    </Panel>
  );
}
