// Text that opens a page. If the page is not in use, it is usual text.
import type { ReactNode } from 'react';
import css from './link.module.css';

interface LinkProps {
  readonly address: string | undefined;
  readonly children: ReactNode;
}

export function Link({ address, children }: LinkProps) {
  if (address === undefined) return children;
  return (
    <a className={css.link} href={address}>
      {children}
    </a>
  );
}
