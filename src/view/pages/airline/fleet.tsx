import type { AircraftItem, AirlinePage } from '../../../model/airline-page.ts';
import { useLabel } from '../../labels.ts';
import { Meter } from '../../parts/meter.tsx';
import { Panel } from '../../parts/panel.tsx';
import { type Column, Table } from '../../parts/table.tsx';
import { useTexts } from '../../texts.ts';

export function Fleet({ page }: { readonly page: AirlinePage }) {
  const label = useLabel();
  const texts = useTexts();
  const columns: readonly Column<AircraftItem>[] = [
    {
      id: 'aircraft',
      label: label('aircraft'),
      type: 'name',
      onNarrow: 'main',
      show: (aircraft) => aircraft.label,
    },
    {
      id: 'number',
      label: label('number'),
      type: 'number',
      onNarrow: 'end',
      show: ({ number }) => texts.number(number),
    },
    {
      id: 'change',
      label: label('change'),
      type: 'number',
      onNarrow: 'part',
      needsLabel: true,
      show: ({ change }) => (change === null ? null : texts.change(change)),
    },
    {
      id: 'meter',
      label: label('meter'),
      labelIsHidden: true,
      type: 'rest',
      onNarrow: 'line',
      show: ({ quotient }) => (quotient === null ? null : <Meter value={quotient} end={1} />),
    },
  ];
  return (
    <Panel title={label('fleet')}>
      <Table columns={columns} items={page.fleet} empty={label('notGiven')} narrow="telephone" />
    </Panel>
  );
}
