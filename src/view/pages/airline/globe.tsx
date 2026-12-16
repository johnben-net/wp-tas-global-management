import { RegisterGlobe } from '../../assemblies/register-globe.tsx';
import { useDashboard } from '../../dashboard.ts';
import { Stack } from '../../parts/stack.tsx';
import type { ContentProps } from './content.ts';

export function Content({ page: { globe } }: ContentProps) {
  const { label, openItem } = useDashboard();
  return (
    <Stack isSmall>
      <RegisterGlobe data={globe} onSelect={(id) => openItem('airports', id)} />
      {globe.lines.length === 0 && <p>{label('noRouteList')}</p>}
    </Stack>
  );
}
