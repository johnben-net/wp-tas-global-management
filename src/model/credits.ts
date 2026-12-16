// The sources of the data from the real world, with the text that the dashboard must show for each one.
import { find, type Register } from './register.ts';
import type { SourceRow } from './types.ts';

/** Gives each source one time. The data of an item can have no source. */
export function creditsOf(
  register: Register,
  sourceIds: readonly (string | null)[],
): readonly SourceRow[] {
  return [...new Set(sourceIds)]
    .flatMap((id) => (id === null ? [] : (find(register, 'sources', id) ?? [])))
    .sort((a, b) => a.label.localeCompare(b.label));
}
