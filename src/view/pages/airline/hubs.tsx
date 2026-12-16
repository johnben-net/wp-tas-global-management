import { List } from '../../assemblies/list.tsx';
import { useValues } from '../../assemblies/values.tsx';
import { useDashboard } from '../../dashboard.ts';
import { Congestion } from '../../parts/congestion.tsx';
import { endOf } from '../../parts/meter.tsx';
import type { ContentProps } from './content.ts';

export function Content({ page }: ContentProps) {
  const { texts } = useDashboard();
  const { airport, movements, share } = useValues();
  const end = endOf(page.hubs.map(({ congestion }) => congestion));
  return (
    <List
      id="hubs"
      items={page.hubs}
      values={{
        airport,
        movements,
        share,
        congestion: (hub) => <Congestion item={hub} end={end} percent={texts.percent} />,
      }}
    />
  );
}
