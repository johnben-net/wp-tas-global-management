import { List } from '../../assemblies/list.tsx';
import { useValues } from '../../assemblies/values.tsx';
import type { ContentProps } from './content.ts';

export function Content({ page }: ContentProps) {
  const { name, letter } = useValues();
  return (
    <List
      id="areas"
      items={page.areas}
      values={{
        name,
        letter,
        notes: ({ notes }) => notes.map((note) => <div key={note}>{note}</div>),
      }}
    />
  );
}
