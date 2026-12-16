// The answers that have no special panel. Thus, a new question makes no code change necessary.
import type { AirlinePage } from '../../../model/airline-page.ts';
import { useLabel } from '../../labels.ts';
import { Facts } from '../../parts/facts.tsx';
import { Lines } from '../../parts/lines.tsx';
import { Panel } from '../../parts/panel.tsx';

export function Answers({ page }: { readonly page: AirlinePage }) {
  const label = useLabel();
  return (
    <Panel title={label('answers')}>
      {page.answers.length === 0 ? (
        <p>{label('notGiven')}</p>
      ) : (
        <Facts
          items={page.answers.map((answer) => ({
            label: answer.label,
            value: <Lines lines={answer.lines} />,
          }))}
        />
      )}
    </Panel>
  );
}
