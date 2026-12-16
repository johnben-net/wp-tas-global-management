// Puts panels in rows. Each panel gives the part of the row that it uses.
import type { ReactNode } from 'react';
import type { PanelWidth } from '../../model/types.ts';
import css from './grid.module.css';
import { Panel } from './panel.tsx';

interface GridProps {
  readonly items: readonly {
    readonly id: string;
    readonly label: string;
    readonly width: PanelWidth;
    readonly content: ReactNode;
  }[];
}

export function Grid({ items }: GridProps) {
  return (
    <div className={css.grid}>
      {items.map(({ id, label, width, content }) => (
        <div key={id} className={css[width]}>
          <Panel title={label}>{content}</Panel>
        </div>
      ))}
    </div>
  );
}
