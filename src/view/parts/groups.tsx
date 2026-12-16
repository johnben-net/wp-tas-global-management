// The values of one property, for example all levels of the congestion. A person can remove each one.
import type { GroupedProperty } from '../../model/groups.ts';
import { useLabel } from '../labels.ts';
import { Level } from './level.tsx';
import { Options } from './options.tsx';

interface GroupsProps {
  readonly property: GroupedProperty;
  readonly onChange: (propertyId: string, groupId: string, isSelected: boolean) => void;
}

export function Groups({ property, onChange }: GroupsProps) {
  const label = useLabel();
  return (
    <Options
      label={label(property.id)}
      items={property.groups.map(({ id, label: name, symbol, number, isRemoved }) => {
        const text = name ?? label('notGiven');
        return {
          id,
          label: symbol === null ? text : <Level as={symbol}>{text}</Level>,
          value: String(number),
          isSelected: !isRemoved,
        };
      })}
      onChange={(id, isSelected) => onChange(property.id, id, isSelected)}
    />
  );
}
