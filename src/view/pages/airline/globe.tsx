import type { AirlinePage } from '../../../model/airline-page.ts';
import { levelsOn } from '../../../model/names.ts';
import { useDashboard } from '../../dashboard.ts';
import { Globe as GlobePart } from '../../parts/globe/globe.tsx';
import { Legend } from '../../parts/legend.tsx';
import { Panel } from '../../parts/panel.tsx';
import { Stack } from '../../parts/stack.tsx';

export function Globe({ page }: { readonly page: AirlinePage }) {
  const { open, label, readLand, openPage } = useDashboard();
  return (
    <Panel title={label('hubsAndRoutes')}>
      <Stack isSmall>
        <GlobePart
          label={label('globe')}
          larger={label('larger')}
          smaller={label('smaller')}
          readLand={readLand}
          data={page.globe}
          onSelect={(id) => openPage('map', id)}
          legend={<Legend items={levelsOn(open.register, open.results.date)} />}
        />
        {page.globe.lines.length === 0 && <p>{label('noRouteList')}</p>}
      </Stack>
    </Panel>
  );
}
