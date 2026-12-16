// Text with the color of its function, for example of a caution.
import type { ReactNode } from 'react';
import type { FunctionName } from '../../model/types.ts';
import css from './marked.module.css';

interface MarkedProps {
  readonly as: FunctionName;
  readonly children: ReactNode;
}

export function Marked({ as, children }: MarkedProps) {
  return <span className={css[as]}>{children}</span>;
}
