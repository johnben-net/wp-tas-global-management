// The values of some properties, for example all levels of the congestion. A person can remove each one.
import { changeGroup, type GroupedProperty, type Removed } from '../../model/groups.ts';
import { useDashboard } from '../dashboard.ts';
import { Level } from '../parts/level.tsx';
import { Options } from '../parts/options.tsx';

interface GroupsProps {
  readonly properties: readonly GroupedProperty[];
  readonly removed: Removed;
  readonly onChange: (removed: Removed) => void;
}

export function Groups({ properties, removed, onChange }: GroupsProps) {
  const { label, texts } = useDashboard();
  return properties.map((property) => (
    <Options
      key={property.id}
      label={label(property.id)}
      items={property.groups.map(({ id, label: name, symbol, number, isRemoved }) => {
        const text = name ?? label('notGiven');
        return {
          id,
          label: symbol === null ? text : <Level as={symbol}>{text}</Level>,
          value: texts.number(number),
          isSelected: !isRemoved,
        };
      })}
      onChange={(id, isSelected) => onChange(changeGroup(removed, property.id, id, isSelected))}
    />
  ));
}
