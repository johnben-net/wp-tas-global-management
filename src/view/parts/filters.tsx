// The filters of a list. On a telephone, a key opens all filters that are not in `first`.
import { type ReactNode, useState } from 'react';
import css from './filters.module.css';
import { Key } from './key.tsx';

interface FiltersProps {
  readonly label: string;
  readonly first: ReactNode;
  readonly children: ReactNode;
}

export function Filters({ label, first, children }: FiltersProps) {
  const [isOpen, setOpen] = useState(false);
  return (
    <search className={css.filters}>
      {first}
      <span className={css.key}>
        <Key isOpen={isOpen} onSelect={() => setOpen(!isOpen)}>
          {label}
        </Key>
      </span>
      <div className={`${css.others} ${isOpen ? '' : css.closed}`}>{children}</div>
    </search>
  );
}
