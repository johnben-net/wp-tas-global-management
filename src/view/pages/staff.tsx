// The decisions that the staff can make, the problems that players can correct, and the data report.
import { type ReactNode, useMemo } from 'react';
import { describeStaffPage, type ReportLine, type StaffLine } from '../../model/staff-page.ts';
import type { FunctionName } from '../../model/types.ts';
import { type PageProps, useDashboard } from '../dashboard.ts';
import { Hidden } from '../parts/hidden.tsx';
import { Marked } from '../parts/marked.tsx';
import { Measured } from '../parts/measured.tsx';
import { Panel } from '../parts/panel.tsx';
import { Sign } from '../parts/sign.tsx';
import { Stack } from '../parts/stack.tsx';
import { type Column, Table } from '../parts/table.tsx';
import { Title } from '../parts/title.tsx';
import { useTexts } from '../texts.ts';

/** Gives a function to all text in a table. */
const markAll = <Item,>(as: FunctionName, columns: readonly Column<Item>[]): Column<Item>[] =>
  columns.map((column) => ({
    ...column,
    show(item) {
      const content: ReactNode = column.show(item);
      return content === null ? null : <Marked as={as}>{content}</Marked>;
    },
  }));

export function Page({ title }: PageProps) {
  const { open, label, limit, addressOf } = useDashboard();
  const texts = useTexts();
  const page = useMemo(() => describeStaffPage(open), [open]);
  const { date, number, activeStatus, decisions, corrections, report } = page;
  const textOf = (id: string, { tier, status, airport, route }: StaffLine) =>
    label(id, {
      outOfDate: label('outOfDate'),
      activeStatus: activeStatus?.label ?? label('notGiven'),
      status: status?.label ?? label('notGiven'),
      tier: tier?.label ?? label('notGiven'),
      airport: airport?.id ?? label('notGiven'),
      ...route,
    });

  const subject: readonly Column<StaffLine>[] = [
    {
      id: 'cause',
      label: label('cause'),
      type: 'name',
      onNarrow: 'main',
      // The cause is the name of the link. Thus, a screen reader also gets the airline or the player.
      show: (line) => (
        <>
          {textOf(line.cause, line)} <Hidden>{line.airline?.name ?? line.player.label}</Hidden>
        </>
      ),
    },
    {
      id: 'player',
      label: label('player'),
      type: 'code',
      onNarrow: 'part',
      show: ({ player }) => player.label,
    },
    {
      id: 'airline',
      label: label('airline'),
      type: 'name',
      onNarrow: 'line',
      show: ({ airline }) =>
        airline && (
          <>
            <Sign sign={airline.sign} /> {airline.name}
          </>
        ),
    },
  ];
  const decision: Column<StaffLine> = {
    id: 'decision',
    label: label('decision'),
    type: 'rest',
    onNarrow: 'line',
    show: (line) => textOf(line.decision, line),
  };
  const ofDecisions: readonly Column<StaffLine>[] = [
    ...subject,
    {
      id: 'from',
      label: label('from'),
      type: 'date',
      onNarrow: 'hidden',
      show: ({ startDate }) => texts.date(startDate),
    },
    decision,
  ];
  const ofCorrections = markAll('caution', [
    ...subject,
    {
      id: 'lastDate',
      label: label('lastDateToCorrect'),
      type: 'date',
      onNarrow: 'line',
      needsLabel: true,
      show: ({ lastDate }) => texts.date(lastDate),
    },
    {
      id: 'remainingDays',
      label: label('remainingDays'),
      type: 'text',
      onNarrow: 'hidden',
      isLessImportant: true,
      show: ({ remainingDays, remainingPart }) => (
        <Measured text={texts.number(remainingDays)} value={remainingPart} end={1} />
      ),
    },
    { ...decision, label: label('decisionAfterDate'), needsLabel: true },
  ]);
  const ofReport = markAll<ReportLine>('problem', [
    {
      id: 'record',
      label: label('record'),
      type: 'rest',
      onNarrow: 'main',
      show: ({ path }) => path,
    },
    {
      id: 'problem',
      label: label('problem'),
      type: 'rest',
      onNarrow: 'line',
      show: ({ message }) => message,
    },
  ]);

  const steps = (all: readonly unknown[]) => ({
    rows: limit('listRows'),
    label: (added: number) => label('showMore', { added, number: texts.number(all.length) }),
  });
  const addressOfLine = ({ airline, player }: StaffLine) =>
    airline ? addressOf('airline', airline.id) : addressOf('players', player.id);
  return (
    <Stack>
      <Title
        text={label(number === 1 ? 'oneItemOn' : 'numberOfItemsOn', {
          date: texts.date(date),
          number: texts.number(number),
        })}
      >
        {title}
      </Title>
      <Panel title={label('decisions', { number: texts.number(decisions.length) })}>
        <Table
          columns={ofDecisions}
          items={decisions}
          empty={label('noDecisions')}
          narrow="tablet"
          addressOf={addressOfLine}
          steps={steps(decisions)}
        />
      </Panel>
      <Panel title={label('corrections', { number: texts.number(corrections.length) })}>
        <Table
          columns={ofCorrections}
          items={corrections}
          empty={label('noCorrections')}
          narrow="tablet"
          addressOf={addressOfLine}
          steps={steps(corrections)}
        />
      </Panel>
      <Panel title={label('dataReport', { number: texts.number(report.length) })}>
        <Table
          columns={ofReport}
          items={report}
          empty={label('noProblems')}
          narrow="tablet"
          steps={steps(report)}
        />
      </Panel>
    </Stack>
  );
}
