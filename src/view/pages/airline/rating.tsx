import type { AirlinePage, EvaluationItem } from '../../../model/airline-page.ts';
import { useDashboard } from '../../dashboard.ts';
import { Facts } from '../../parts/facts.tsx';
import { Link } from '../../parts/link.tsx';
import { Marked } from '../../parts/marked.tsx';
import { Panel } from '../../parts/panel.tsx';
import { Condition, Sign } from '../../parts/sign.tsx';
import { Stack } from '../../parts/stack.tsx';
import { type Column, Table } from '../../parts/table.tsx';
import { useTexts } from '../../texts.ts';

export function Rating({ page }: { readonly page: AirlinePage }) {
  const { label, addressOf } = useDashboard();
  const texts = useTexts();
  const { airline, lastDate, newSubmissionAt, evaluations } = page;
  const { sign, player, tier, status, sentAt } = airline;

  const facts = [
    {
      label: label('player'),
      value: <Link address={addressOf('players', player.id)}>{player.label}</Link>,
    },
    { label: label('tier'), value: tier?.label ?? label('notGiven') },
    {
      label: label('status'),
      value: status ? <Marked as={status.function}>{status.label}</Marked> : label('notGiven'),
    },
    { label: label('formDate'), value: texts.date(sentAt) },
    ...(lastDate === null ? [] : [{ label: label('lastDate'), value: texts.date(lastDate) }]),
    ...(newSubmissionAt === null
      ? []
      : [
          {
            label: label('newForm'),
            value: <Marked as="new">{texts.date(newSubmissionAt)}</Marked>,
          },
        ]),
  ];
  const columns: readonly Column<EvaluationItem>[] = [
    {
      id: 'date',
      label: label('evaluation'),
      type: 'rest',
      onNarrow: 'main',
      show: ({ date }) => texts.date(date),
    },
    {
      id: 'letter',
      label: label('letter'),
      type: 'number',
      onNarrow: 'end',
      show: ({ letter }) => letter && <Marked as={letter.function}>{letter.label}</Marked>,
    },
    {
      id: 'fleet',
      label: label('fleet'),
      type: 'number',
      onNarrow: 'part',
      needsLabel: true,
      show: ({ fleetSize }) => texts.number(fleetSize),
    },
  ];

  return (
    <Panel title={label('rating')}>
      <Stack isSmall>
        <div>
          <Sign sign={sign} isLarge /> <Condition sign={sign} />
        </div>
        <Facts items={facts} />
        {evaluations.length > 0 && (
          <Table columns={columns} items={evaluations} empty="" narrow="telephone" />
        )}
      </Stack>
    </Panel>
  );
}
