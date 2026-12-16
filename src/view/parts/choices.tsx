// Some lists. A person can select one value from each list.
import type { Choice, Selected } from '../../model/choices.ts';
import { useLabel } from '../labels.ts';
import { ListField } from './field.tsx';

interface ChoicesProps {
  readonly items: readonly Choice[];
  readonly selected: Selected;
  readonly onChange: (selected: Selected) => void;
}

export function Choices({ items, selected, onChange }: ChoicesProps) {
  const label = useLabel();
  return items.map((choice) => (
    <ListField
      key={choice.id}
      label={label(choice.id)}
      all={label('all')}
      items={choice.items}
      value={selected[choice.id] ?? ''}
      onChange={(itemId) => onChange({ ...selected, [choice.id]: itemId })}
    />
  ));
}
