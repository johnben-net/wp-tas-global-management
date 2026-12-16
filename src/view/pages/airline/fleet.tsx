import { List } from '../../assemblies/list.tsx';
import { useValues } from '../../assemblies/values.tsx';
import { useDashboard } from '../../dashboard.ts';
import { Meter } from '../../parts/meter.tsx';
import type { ContentProps } from './content.ts';

export function Content({ page }: ContentProps) {
  const { texts } = useDashboard();
  const { name } = useValues();
  return (
    <List
      id="fleet"
      items={page.fleet}
      values={{
        name,
        number: ({ number }) => texts.number(number),
        change: ({ change }) => (change === null ? null : texts.change(change)),
        meter: ({ quotient }) => (quotient === null ? null : <Meter value={quotient} end={1} />),
      }}
    />
  );
}
