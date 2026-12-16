// A field where a person writes text, or a list where a person selects one item.
import type { ReactNode } from 'react';
import frame from '../styles/frame.module.css';
import { join } from '../styles/join.ts';
import text from '../styles/text.module.css';
import css from './field.module.css';

interface FieldProps {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
}

export function TextField({ label, value, onChange }: FieldProps) {
  return (
    <label className={css.field}>
      <span className={join(text.label, css.label)}>{label}</span>
      <input
        className={join(frame.frame, css.control)}
        type="text"
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

interface ListFieldProps extends FieldProps {
  /** The name of the empty value, for example "All". If it is missing, there is no empty value. */
  readonly all?: string;
  readonly items: readonly { readonly id: string; readonly label: string }[];
}

export function ListField({ label, value, onChange, all, items }: ListFieldProps): ReactNode {
  return (
    <label className={join(css.field, css.list)}>
      <span className={join(text.label, css.label)}>{label}</span>
      <select
        className={join(frame.frame, css.control)}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {all !== undefined && <option value="">{all}</option>}
        {items.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
          </option>
        ))}
      </select>
    </label>
  );
}
