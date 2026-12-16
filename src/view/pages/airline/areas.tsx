import type { AirlinePage, AreaItem } from '../../../model/airline-page.ts';
import { useLabel } from '../../labels.ts';
import { Marked } from '../../parts/marked.tsx';
import { Panel } from '../../parts/panel.tsx';
import { type Column, Table } from '../../parts/table.tsx';

export function Areas({ page }: { readonly page: AirlinePage }) {
  const label = useLabel();
  const columns: readonly Column<AreaItem>[] = [
    {
      id: 'area',
      label: label('area'),
      type: 'code',
      onNarrow: 'main',
      show: (area) => area.label,
    },
    {
      id: 'letter',
      label: label('letter'),
      type: 'code',
      onNarrow: 'end',
      show: ({ letter }) => letter && <Marked as={letter.function}>{letter.label}</Marked>,
    },
    {
      id: 'notes',
      label: label('notes'),
      type: 'rest',
      onNarrow: 'line',
      show: ({ notes }) => notes.map((note) => <div key={note}>{note}</div>),
    },
  ];
  return (
    <Panel title={label('areas')}>
      <Table columns={columns} items={page.areas} empty={label('unrated')} narrow="telephone" />
    </Panel>
  );
}
