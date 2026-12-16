import type { AirlinePage, HubItem } from '../../../model/airline-page.ts';
import { useLabel } from '../../labels.ts';
import { Congestion } from '../../parts/congestion.tsx';
import { endOf } from '../../parts/meter.tsx';
import { Panel } from '../../parts/panel.tsx';
import { type Column, Table } from '../../parts/table.tsx';
import { useTexts } from '../../texts.ts';

export function Hubs({ page }: { readonly page: AirlinePage }) {
  const label = useLabel();
  const texts = useTexts();
  const end = endOf(page.hubs.map(({ congestion }) => congestion));
  const columns: readonly Column<HubItem>[] = [
    {
      id: 'airport',
      label: label('airport'),
      type: 'rest',
      onNarrow: 'main',
      show: (hub) => `${hub.id} ${hub.label}`,
    },
    {
      id: 'movements',
      label: label('movements'),
      type: 'number',
      onNarrow: 'part',
      needsLabel: true,
      show: ({ movements }) => texts.number(movements),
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
      id: 'congestion',
      label: label('congestion'),
      type: 'text',
      onNarrow: 'line',
      show: (hub) => <Congestion item={hub} end={end} percent={texts.percent} />,
    },
  ];
  return (
    <Panel title={label('hubs')}>
      <Table columns={columns} items={page.hubs} empty={label('notGiven')} narrow="telephone" />
    </Panel>
  );
}
