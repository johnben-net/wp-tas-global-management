// One line with the link to the credits of all sources, and the credits that must be near their data.
import { creditsOf } from '../../model/credits.ts';
import { useDashboard } from '../dashboard.ts';
import { Credits } from '../parts/credits.tsx';

interface SourcesProps {
  /** Items with data from a source that possibly makes a credit necessary near its data */
  readonly items?: readonly { readonly sourceIds: readonly (string | null)[] }[];
}

export function Sources({ items = [] }: SourcesProps) {
  const { open, label } = useDashboard();
  const credits = creditsOf(
    open.register,
    items.flatMap(({ sourceIds }) => sourceIds),
  );
  return credits.length === 0 ? null : (
    <Credits items={credits} separator={label('betweenLinks')} />
  );
}
