// The link to the credits of all sources, and the credits that must be near their data.
import { nameComparison } from './names.ts';
import { find, type Register } from './register.ts';

export interface CreditItem {
  readonly id: string;
  readonly label: string;
  readonly url: string;
}

/** Gives each source one time. The data of an item can have no source. */
export function creditsOf(
  register: Register,
  sourceIds: readonly (string | null)[],
): readonly CreditItem[] {
  const compareNames = nameComparison(register);
  const nearData = [...new Set(sourceIds)]
    .flatMap((id) => (id === null ? [] : (find(register, 'sources', id) ?? [])))
    .flatMap(({ id, url, shortCredit }) =>
      shortCredit === null ? [] : [{ id, label: shortCredit, url }],
    )
    .sort((a, b) => compareNames(a.label, b.label));
  const all = find(register, 'links', 'credits');
  return all ? [all, ...nearData] : nearData;
}
