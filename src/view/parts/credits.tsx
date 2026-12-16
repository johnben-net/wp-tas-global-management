// The sources of the data, with the text that each source makes necessary.
import type { SourceRow } from '../../model/types.ts';
import css from './credits.module.css';

export function Credits({ items }: { readonly items: readonly SourceRow[] }) {
  return (
    <ul className={css.credits}>
      {items.map(({ id, url, credit }) => (
        <li key={id}>
          <a className={css.link} href={url} rel="noreferrer">
            {credit}
          </a>
        </li>
      ))}
    </ul>
  );
}
