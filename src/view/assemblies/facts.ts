// The values of one item, each with its name. The facts table gives the values and their sequence.
import { rowOn } from '../../model/register.ts';
import type { FactsId } from '../../model/types.ts';
import { useDashboard } from '../dashboard.ts';

/** A value that is empty is not in the result. A name can contain values, for example "Share of {country}". */
export function useFacts<Item, Value>(
  id: FactsId,
  item: Item,
  values: Readonly<Record<string, (item: Item) => Value | null>>,
  ofNames?: Readonly<Record<string, string>>,
): { label: string; value: Value }[] {
  const { open, label } = useDashboard();
  const facts = rowOn(open.register, 'facts', id, open.results.date);
  return (facts?.values ?? []).flatMap((fact) => {
    const value = values[fact.id]?.(item) ?? null;
    return value === null ? [] : { label: label(fact.labelId, ofNames), value };
  });
}
