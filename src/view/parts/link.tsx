// Text that opens a page. If the page is not in use, it is usual text.
import type { ReactNode } from 'react';
import { join } from '../styles/join.ts';
import text from '../styles/text.module.css';
import css from './link.module.css';

interface LinkProps {
  readonly address: string | undefined;
  /** True for an address that is not in the dashboard. Then, the other server does not get our address. */
  readonly isExternal?: boolean;
  readonly children: ReactNode;
}

export function Link({ address, isExternal, children }: LinkProps) {
  if (address === undefined) return children;
  return (
    <a
      className={join(text.opens, css.link)}
      href={address}
      rel={isExternal ? 'noreferrer' : undefined}
    >
      {children}
    </a>
  );
}
