import type { AirlinePage, HubItem } from '../../../model/airline-page.ts';
import { useLabel } from '../../labels.ts';
import { Level } from '../../parts/level.tsx';
import { endOf, Meter } from '../../parts/meter.tsx';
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
      type: 'number',
      onNarrow: 'part',
      needsLabel: true,
      show: ({ share }) => texts.percent(share),
    },
    {
      id: 'congestion',
      label: label('congestion'),
      type: 'text',
      onNarrow: 'line',
      show: ({ congestion, level }) => (
        <Level as={level?.function ?? 'notGiven'} label={level?.label ?? ''}>
          {texts.percent(congestion)}
          {congestion !== null && <Meter value={congestion} end={end} showsFull />}
        </Level>
      ),
    },
  ];
  return (
    <Panel title={label('hubs')}>
      <Table columns={columns} items={page.hubs} empty={label('notGiven')} narrow="telephone" />
    </Panel>
  );
}
