// Puts items below each other, with the same space between them.
import type { ReactNode } from 'react';
import css from './stack.module.css';

interface StackProps {
  readonly children: ReactNode;
  readonly isSmall?: boolean;
}

export function Stack({ children, isSmall }: StackProps) {
  return <div className={isSmall ? `${css.stack} ${css.small}` : css.stack}>{children}</div>;
}
