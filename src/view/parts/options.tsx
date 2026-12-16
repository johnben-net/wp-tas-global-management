// Some options. A person can select each one.
import { type ReactNode, useId } from 'react';
import { join } from '../styles/join.ts';
import text from '../styles/text.module.css';
import css from './options.module.css';

interface OptionsProps {
  readonly label: string;
  readonly items: readonly {
    readonly id: string;
    readonly label: ReactNode;
    /** For example, the number of airlines with this value. */
    readonly value?: string;
    readonly isSelected: boolean;
  }[];
  readonly onChange: (id: string, isSelected: boolean) => void;
}

export function Options({ label, items, onChange }: OptionsProps) {
  const name = useId();
  return (
    <fieldset className={css.options} aria-labelledby={name}>
      <div className={join(text.label, css.label)} id={name}>
        {label}
      </div>
      {items.map((item) => (
        <label key={item.id} className={css.option}>
          <input
            className={css.input}
            type="checkbox"
            checked={item.isSelected}
            onChange={(event) => onChange(item.id, event.target.checked)}
          />
          <span className={css.box} />
          <span className={css.name}>{item.label}</span>
          {item.value}
        </label>
      ))}
    </fieldset>
  );
}
