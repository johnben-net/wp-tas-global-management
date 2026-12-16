// The symbol of a congestion level, with its color. The color also applies to the text after it.
import type { ReactNode } from 'react';
import type { CongestionName } from '../../model/types.ts';
import { Hidden } from './hidden.tsx';
import css from './level.module.css';

interface LevelProps {
  readonly as: CongestionName | 'notGiven';
  /** Only for a screen reader. It is not necessary if the text has the name of the level. */
  readonly label?: string | undefined;
  readonly children?: ReactNode;
}

export function Level({ as, label, children }: LevelProps) {
  return (
    <span className={`${css.level} ${css[as]}`}>
      <span className={css.symbol} />
      {label && <Hidden>{label}</Hidden>}
      {children}
    </span>
  );
}
