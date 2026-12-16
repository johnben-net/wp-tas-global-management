import type { ReactNode } from 'react';
import { useFacts } from '../../assemblies/facts.ts';
import { List } from '../../assemblies/list.tsx';
import { useValues } from '../../assemblies/values.tsx';
import { useDashboard } from '../../dashboard.ts';
import { Facts } from '../../parts/facts.tsx';
import { Marked } from '../../parts/marked.tsx';
import { LargeSign } from '../../parts/sign.tsx';
import { Stack } from '../../parts/stack.tsx';
import type { ContentProps } from './content.ts';

export function Content({ page }: ContentProps) {
  const { texts } = useDashboard();
  const { playerLink, tier, status, formDate, letter, fleetSize } = useValues();
  const { airline, lastDate, newSubmissionAt, evaluations } = page;
  const facts = useFacts<typeof airline, ReactNode>('rating', airline, {
    playerLink,
    tier,
    status,
    formDate,
    lastDate: () => lastDate && texts.date(lastDate),
    newForm: () => newSubmissionAt && <Marked as="new">{texts.date(newSubmissionAt)}</Marked>,
  });
  return (
    <Stack isSmall>
      <LargeSign sign={airline.sign} />
      <Facts items={facts} />
      <List
        id="evaluations"
        items={evaluations}
        values={{ date: ({ date }) => texts.date(date), letter, fleetSize }}
      />
    </Stack>
  );
}
