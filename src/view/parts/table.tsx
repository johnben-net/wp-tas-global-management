// A table. The page gives its columns, and the theme gives the width of each type of column.
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Hidden } from './hidden.tsx';
import { Key } from './key.tsx';
import css from './table.module.css';

export interface Column<Item> {
  readonly id: string;
  readonly label: string;
  /** If true, only a screen reader gets the label. */
  readonly labelIsHidden?: boolean;
  readonly type: 'symbol' | 'code' | 'percent' | 'number' | 'date' | 'text' | 'name' | 'rest';
  readonly show: (item: Item) => ReactNode;
  /**
   * The position when each row is some short lines. The items "start", "main", and "end" make the
   * first line. All items "part" make the next line. Each item "line" has its line.
   */
  readonly onNarrow: 'start' | 'main' | 'end' | 'part' | 'line' | 'hidden';
  /** If true, the short lines also show the label. If not, only a screen reader gets it there. */
  readonly needsLabel?: boolean;
  /** If true, a laptop does not show the column. */
  readonly isLessImportant?: boolean;
}

interface TableProps<Item> {
  readonly columns: readonly Column<Item>[];
  readonly items: readonly Item[];
  /** The text if there are no items. */
  readonly empty: string;
  /** The largest screen that shows each row as some short lines, or "always" in a narrow panel. */
  readonly narrow: 'always' | 'tablet' | 'telephone';
  readonly addressOf?: (item: Item) => string | undefined;
  /** Shows only some rows first. A key adds more rows. */
  readonly steps?: { readonly rows: number; readonly label: (added: number) => string };
}

const NARROW = { always: css.always, tablet: css.fromTablet, telephone: css.fromTelephone };

const namesOf = (...names: readonly (string | false | undefined)[]) =>
  names.filter(Boolean).join(' ');

export function Table<Item extends { readonly id: string }>(props: TableProps<Item>) {
  const { columns, items, empty, narrow, addressOf, steps } = props;
  // The number of times that a person selected the key for more rows.
  const [added, setAdded] = useState(0);
  const firstNew = steps ? steps.rows * added : 0;
  const end = steps ? firstNew + steps.rows : items.length;
  const newRow = useRef<HTMLTableRowElement>(null);
  useEffect(() => {
    // The key can go away. Thus, the focus moves to the first new row.
    if (added > 0) newRow.current?.focus();
  }, [added]);
  const hasLinks = items.some((item) => addressOf?.(item) !== undefined);

  const classOf = ({ type, onNarrow, isLessImportant }: Column<Item>) =>
    namesOf(css[type], css[onNarrow], isLessImportant && css.lessImportant);
  const cellOf = (item: Item, column: Column<Item>) => {
    const { id, label, show, onNarrow, needsLabel } = column;
    const content = show(item);
    const address = onNarrow === 'main' ? addressOf?.(item) : undefined;
    const isRowHeader = onNarrow === 'main';
    const Cell = isRowHeader ? 'th' : 'td';
    return (
      <Cell key={id} className={classOf(column)} scope={isRowHeader ? 'row' : undefined}>
        {onNarrow !== 'main' && content !== null && (
          <span className={`${css.label} ${needsLabel ? '' : css.forReader}`}>{`${label} `}</span>
        )}
        {address === undefined ? (
          content
        ) : (
          <a className={css.link} href={address}>
            {content}
          </a>
        )}
      </Cell>
    );
  };

  if (items.length === 0) return <p>{empty}</p>;
  return (
    <>
      <table
        className={namesOf(
          css.table,
          NARROW[narrow],
          columns.some(({ onNarrow }) => onNarrow === 'start') && css.withStart,
        )}
      >
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.id} className={classOf(column)} scope="col">
                {column.labelIsHidden ? <Hidden>{column.label}</Hidden> : column.label}
              </th>
            ))}
            {hasLinks && <td className={css.last} />}
          </tr>
        </thead>
        <tbody>
          {items.slice(0, end).map((item, index) => (
            <tr
              key={item.id}
              {...(added > 0 && index === firstNew && { ref: newRow, tabIndex: -1 })}
            >
              {columns.map((column) => cellOf(item, column))}
              {hasLinks && <td className={`${css.last} ${css.open}`} aria-hidden="true" />}
            </tr>
          ))}
        </tbody>
      </table>
      {steps && items.length > end && (
        <p className={css.after}>
          <Key onSelect={() => setAdded(added + 1)}>
            {steps.label(Math.min(steps.rows, items.length - end))}
          </Key>
        </p>
      )}
    </>
  );
}
