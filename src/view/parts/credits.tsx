// The sources of the data, with the text that each source makes necessary.
import type { SourceRow } from '../../model/types.ts';
import css from './credits.module.css';
import { Link } from './link.tsx';

export function Credits({ items }: { readonly items: readonly SourceRow[] }) {
  return (
    <ul className={css.credits}>
      {items.map(({ id, url, credit }) => (
        <li key={id}>
          <Link address={url} isExternal>
            {credit}
          </Link>
        </li>
      ))}
    </ul>
  );
}
