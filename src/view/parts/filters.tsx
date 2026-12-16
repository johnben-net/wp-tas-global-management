// The filters of a list. On a telephone, a key opens all filters that are not in `first`.
import { type ReactNode, useState } from 'react';
import { useLabel } from '../labels.ts';
import { join } from '../styles/join.ts';
import css from './filters.module.css';
import { Key } from './key.tsx';

interface FiltersProps {
  readonly first: ReactNode;
  readonly children: ReactNode;
}

export function Filters({ first, children }: FiltersProps) {
  const label = useLabel();
  const [isOpen, setOpen] = useState(false);
  return (
    <search className={css.filters}>
      {first}
      <span className={css.key}>
        <Key isOpen={isOpen} onSelect={() => setOpen(!isOpen)}>
          {label('filters')}
        </Key>
      </span>
      <div className={join(css.others, !isOpen && css.closed)}>{children}</div>
    </search>
  );
}
