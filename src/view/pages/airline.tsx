// One airline. Each panel is one module. To add or remove a panel, change only the list PANELS.
import type { ComponentType } from 'react';
import { type AirlinePage, describeAirlinePage } from '../../model/airline-page.ts';
import { type PageProps, useDashboard } from '../dashboard.ts';
import { Grid, type Width } from '../parts/grid.tsx';
import { Stack } from '../parts/stack.tsx';
import { Title } from '../parts/title.tsx';
import { Answers } from './airline/answers.tsx';
import { Areas } from './airline/areas.tsx';
import { Fleet } from './airline/fleet.tsx';
import { Globe } from './airline/globe.tsx';
import { Hubs } from './airline/hubs.tsx';
import { Profile } from './airline/profile.tsx';
import { Rating } from './airline/rating.tsx';

const PANELS: readonly {
  readonly id: string;
  readonly width: Width;
  readonly Panel: ComponentType<{ readonly page: AirlinePage }>;
}[] = [
  { id: 'rating', width: 'third', Panel: Rating },
  { id: 'globe', width: 'twoThirds', Panel: Globe },
  { id: 'areas', width: 'half', Panel: Areas },
  { id: 'profile', width: 'half', Panel: Profile },
  { id: 'hubs', width: 'half', Panel: Hubs },
  { id: 'fleet', width: 'half', Panel: Fleet },
  { id: 'answers', width: 'half', Panel: Answers },
];

export function Page({ title, itemId, back }: PageProps) {
  const { open, label } = useDashboard();
  const page = describeAirlinePage(open, itemId);
  if (page === undefined) return <Title text={label('notFound')}>{title}</Title>;
  const { name, codes, country } = page.airline;
  return (
    <Stack>
      <Title text={[codes, country?.label].filter(Boolean).join(', ')} back={back}>
        {name}
      </Title>
      <Grid
        items={PANELS.map(({ id, width, Panel }) => ({
          id,
          width,
          content: <Panel page={page} />,
        }))}
      />
    </Stack>
  );
}
