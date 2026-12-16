// Puts items below each other, with the same space between them.
import type { ReactNode } from 'react';
import css from './stack.module.css';

interface StackProps {
  readonly children: ReactNode;
  readonly isSmall?: boolean;
  /** If true, the last item uses all the height that stays on the screen. */
  readonly isFull?: boolean;
}

export function Stack({ children, isSmall, isFull }: StackProps) {
  const names = [css.stack, isSmall && css.small, isFull && css.full];
  return <div className={names.filter(Boolean).join(' ')}>{children}</div>;
}
