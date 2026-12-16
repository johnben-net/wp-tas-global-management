// The sources of the data from the real world that a page shows.
import { creditsOf } from '../../model/credits.ts';
import { useDashboard } from '../dashboard.ts';
import { Credits } from '../parts/credits.tsx';
import { Panel } from '../parts/panel.tsx';

interface SourcesProps {
  readonly items: readonly { readonly sourceIds: readonly (string | null)[] }[];
}

export function Sources({ items }: SourcesProps) {
  const { open, label } = useDashboard();
  const credits = creditsOf(
    open.register,
    items.flatMap(({ sourceIds }) => sourceIds),
  );
  if (credits.length === 0) return null;
  return (
    <Panel title={label('sources')}>
      <Credits items={credits} />
    </Panel>
  );
}
