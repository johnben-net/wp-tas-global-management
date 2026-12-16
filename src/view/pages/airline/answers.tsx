// The answers that have no special panel. Thus, a new question makes no code change necessary.
import { linesOf } from '../../../model/answers.ts';
import { useDashboard } from '../../dashboard.ts';
import { Facts } from '../../parts/facts.tsx';
import { Lines } from '../../parts/lines.tsx';
import type { ContentProps } from './content.ts';

export function Content({ page }: ContentProps) {
  const { open, label, texts } = useDashboard();
  if (page.answers.length === 0) return <p>{label('notGiven')}</p>;
  return (
    <Facts
      items={page.answers.map(({ label: question, type, answer }) => ({
        label: question,
        value: <Lines lines={linesOf(open.register, type, answer, texts.number)} />,
      }))}
    />
  );
}
