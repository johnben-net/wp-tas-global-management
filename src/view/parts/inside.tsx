// The name of an item that is a part of the item above it in a list.
import type { ReactNode } from 'react';
import css from './inside.module.css';

export function Inside({ children }: { readonly children: ReactNode }) {
  return <span className={css.inside}>{children}</span>;
}
