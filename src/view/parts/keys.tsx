// Some keys. Only one of them is selected.
import { Key } from './key.tsx';
import css from './keys.module.css';

interface KeysProps<Value> {
  readonly label: string;
  readonly items: readonly { readonly value: Value; readonly label: string }[];
  readonly selected: Value;
  readonly onSelect: (value: Value) => void;
}

export function Keys<Value extends string | boolean>(props: KeysProps<Value>) {
  const { label, items, selected, onSelect } = props;
  return (
    <fieldset className={css.keys} aria-label={label}>
      {items.map((item) => (
        <Key
          key={String(item.value)}
          isSelected={item.value === selected}
          onSelect={() => onSelect(item.value)}
        >
          {item.label}
        </Key>
      ))}
    </fieldset>
  );
}
