// Puts panels in rows. Each panel gives the part of the row that it uses.
import type { ReactNode } from 'react';
import css from './grid.module.css';

export type Width = 'third' | 'half' | 'twoThirds';

interface GridProps {
  readonly items: readonly {
    readonly id: string;
    readonly width: Width;
    readonly content: ReactNode;
  }[];
}

export function Grid({ items }: GridProps) {
  return (
    <div className={css.grid}>
      {items.map(({ id, width, content }) => (
        <div key={id} className={css[width]}>
          {content}
        </div>
      ))}
    </div>
  );
}
