// The list where a person selects the sequence of the items.
import { useLabel } from '../labels.ts';
import { ListField } from './field.tsx';

interface SequenceProps {
  /** The identifier of a sequence is also the one of its label. */
  readonly items: readonly { readonly id: string }[];
  readonly value: string;
  readonly onChange: (id: string) => void;
}

export function Sequence({ items, value, onChange }: SequenceProps) {
  const label = useLabel();
  return (
    <ListField
      label={label('sequence')}
      items={items.map(({ id }) => ({ id, label: label(id) }))}
      value={value}
      onChange={onChange}
    />
  );
}
