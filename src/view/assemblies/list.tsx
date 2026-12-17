// A list of items. The list table gives its columns, their sequence, and their positions. The page gives
// only the appearance of each value.
import type { ReactNode } from 'react';
import { rowOn } from '../../model/register.ts';
import type { ListId } from '../../model/types.ts';
import { useDashboard } from '../dashboard.ts';
import { Table } from '../parts/table.tsx';

interface ListProps<Item> {
  readonly id: ListId;
  readonly items: readonly Item[];
  /** The number of items before the filters. It is not necessary if the list has no filters. */
  readonly total?: number;
  /** The list table selects some of these values. Its columns have the same names. */
  readonly values: Readonly<Record<string, (item: Item) => ReactNode>>;
  readonly addressOf?: (item: Item) => string | undefined;
}

export function List<Item extends { readonly id: string }>(props: ListProps<Item>) {
  const { id, items, total = 0, values, addressOf } = props;
  const { open, label, limit, texts } = useDashboard();
  const list = rowOn(open.register, 'lists', id, open.results.date);
  if (list === undefined) return null;
  if (items.length === 0) {
    const emptyId = total > 0 ? list.notFoundId : list.emptyId;
    return emptyId && <p>{label(emptyId)}</p>;
  }
  const number = texts.number(items.length);
  return (
    <Table
      columns={list.columns.flatMap((column) => {
        const show = values[column.id];
        return show ? { ...column, label: label(column.labelId), show } : [];
      })}
      items={items}
      shortLines={list.shortLines}
      isCompact={list.isCompact}
      as={list.function}
      addressOf={addressOf}
      steps={
        list.hasSteps
          ? {
              rows: limit('listRows'),
              label: (added) => label('showMore', { added: texts.number(added), number }),
            }
          : undefined
      }
    />
  );
}
