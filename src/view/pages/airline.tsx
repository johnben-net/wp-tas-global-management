// One airline. The panel table gives the title, the position, and the width of each panel.
import { nameOfAirline } from '../../model/airline-item.ts';
import { describeAirlinePage } from '../../model/airline-page.ts';
import { listOf } from '../../model/labels.ts';
import { rowsInSequence } from '../../model/register.ts';
import { type NameOfItem, type PageProps, useDashboard } from '../dashboard.ts';
import { Grid } from '../parts/grid.tsx';
import { Stack } from '../parts/stack.tsx';
import { Title } from '../parts/title.tsx';
import type { PanelModule } from './airline/content.ts';

/** Each file in this folder is the contents of one panel. The row in the panel table has the same name. */
const MODULES = import.meta.glob<PanelModule>('./airline/*.tsx', { eager: true });

export const nameOfItem: NameOfItem = nameOfAirline;

export function Page({ title, itemId, back }: PageProps) {
  const { open, label } = useDashboard();
  const page = describeAirlinePage(open, itemId);
  if (page === undefined)
    return (
      <Title text={label('notFound')} back={back}>
        {title}
      </Title>
    );
  const { name, codes, country } = page.airline;
  const texts = [codes, country?.label].flatMap((text) => text ?? []);
  return (
    <Stack>
      <Title text={listOf(label, texts)} back={back}>
        {name}
      </Title>
      <Grid
        items={rowsInSequence(open.register, 'panels', open.results.date).flatMap((panel) => {
          const Content = MODULES[`./airline/${panel.id}.tsx`]?.Content;
          if (Content === undefined) return [];
          return { ...panel, content: <Content page={page} /> };
        })}
      />
    </Stack>
  );
}
