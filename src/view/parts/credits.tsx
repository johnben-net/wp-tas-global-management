// The credits of the sources, on one line.
import type { CreditItem } from '../../model/credits.ts';
import css from './credits.module.css';
import { Link } from './link.tsx';

interface CreditsProps {
  readonly items: readonly CreditItem[];
  /** The symbol between 2 credits. If they are not on the same line, it stays with the first one. */
  readonly separator: string;
}

export function Credits({ items, separator }: CreditsProps) {
  return (
    <ul className={css.credits}>
      {items.map(({ id, url, label }, index) => (
        <li key={id}>
          <Link address={url} isExternal>
            {label}
          </Link>
          {index < items.length - 1 && (
            <span className={css.separator} aria-hidden="true">
              {separator}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
