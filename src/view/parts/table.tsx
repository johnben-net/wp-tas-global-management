// A table. The owner gives its columns, and the theme gives the width of each type of column.
import { type ReactNode, useEffect, useRef, useState } from 'react';
import type { ColumnRow, FunctionName, ListRow } from '../../model/types.ts';
import { join } from '../styles/join.ts';
import text from '../styles/text.module.css';
import { Hidden } from './hidden.tsx';
import { Key } from './key.tsx';
import { Marked } from './marked.tsx';
import css from './table.module.css';

/** The list table gives the properties of a column, and the page gives its values. */
export interface Column<Item> extends ColumnRow {
  readonly label: string;
  readonly show: (item: Item) => ReactNode;
}

interface TableProps<Item> {
  readonly columns: readonly Column<Item>[];
  readonly items: readonly Item[];
  readonly shortLines: ListRow['shortLines'];
  readonly isCompact: boolean;
  /** The function of all text in the table */
  readonly as: FunctionName | null;
  readonly addressOf?: ((item: Item) => string | undefined) | undefined;
  /** Shows only some rows first. A key adds more rows. */
  readonly steps?: { readonly rows: number; readonly label: (added: number) => string } | undefined;
}

const SHORT_LINES = { always: css.always, tablet: css.fromTablet, telephone: css.fromTelephone };

export function Table<Item extends { readonly id: string }>(props: TableProps<Item>) {
  const { columns, items, shortLines, isCompact, as, addressOf, steps } = props;
  // The number of times that a person selected the key for more rows.
  const [added, setAdded] = useState(0);
  // The number of rows can have no limit. Then, all rows show at the start.
  const firstNew = steps && added > 0 ? steps.rows * added : 0;
  const end = steps ? firstNew + steps.rows : items.length;
  const newRow = useRef<HTMLTableRowElement>(null);
  useEffect(() => {
    // The key can go away. Thus, the focus moves to the first new row.
    if (added > 0) newRow.current?.focus();
  }, [added]);
  const hasLinks = items.some((item) => addressOf?.(item) !== undefined);

  const classOf = ({ width, position, isLessImportant }: Column<Item>) =>
    join(css[width], css[position], isLessImportant && css.lessImportant);
  const contentOf = (item: Item, { show, position }: Column<Item>) => {
    const value = show(item);
    if (value === null) return null;
    const content = as === null ? value : <Marked as={as}>{value}</Marked>;
    const address = position === 'main' ? addressOf?.(item) : undefined;
    if (address === undefined) return content;
    return (
      <a className={join(text.opens, css.link)} href={address}>
        {content}
      </a>
    );
  };
  const cellOf = (item: Item, column: Column<Item>) => {
    const content = contentOf(item, column);
    if (column.position === 'main')
      return (
        <th key={column.id} className={classOf(column)} scope="row">
          {content}
        </th>
      );
    const name = `${column.label} `;
    return (
      <td key={column.id} className={classOf(column)}>
        {content !== null && (
          <span className={css.label}>
            {column.labelOn === 'all' ? name : <Hidden>{name}</Hidden>}
          </span>
        )}
        {content}
      </td>
    );
  };

  return (
    <>
      <table
        className={join(
          css.table,
          SHORT_LINES[shortLines],
          isCompact && css.compact,
          columns.some(({ position }) => position === 'start') && css.withStart,
        )}
      >
        <thead>
          <tr className={text.label}>
            {columns.map((column) => (
              <th key={column.id} className={classOf(column)} scope="col">
                {column.labelOn === 'none' ? <Hidden>{column.label}</Hidden> : column.label}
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
              {hasLinks && <td className={join(css.last, css.open)} aria-hidden="true" />}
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
