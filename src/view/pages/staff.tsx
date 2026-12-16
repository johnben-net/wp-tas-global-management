// The decisions that the staff can make, the problems that players can correct, and the data report.
import { useMemo } from 'react';
import { describeStaffPage, type StaffLine } from '../../model/staff-page.ts';
import { List } from '../assemblies/list.tsx';
import { useValues } from '../assemblies/values.tsx';
import { type PageProps, useDashboard } from '../dashboard.ts';
import { Hidden } from '../parts/hidden.tsx';
import { Measured } from '../parts/measured.tsx';
import { Panel } from '../parts/panel.tsx';
import { Sign } from '../parts/sign.tsx';
import { Stack } from '../parts/stack.tsx';
import { Title } from '../parts/title.tsx';

export function Page({ title }: PageProps) {
  const { open, label, addressOf, texts } = useDashboard();
  const { player } = useValues();
  const { date, number, decisions, corrections, report } = useMemo(
    () => describeStaffPage(open),
    [open],
  );

  const values = {
    // The cause is the name of the link. Thus, a screen reader also gets the airline or the player.
    cause: (line: StaffLine) => (
      <>
        {line.causeText} <Hidden>{line.airline?.name ?? line.player.label}</Hidden>
      </>
    ),
    player,
    airline: ({ airline }: StaffLine) =>
      airline && (
        <>
          <Sign sign={airline.sign} /> {airline.name}
        </>
      ),
    startDate: ({ startDate }: StaffLine) => texts.date(startDate),
    lastDate: ({ lastDate }: StaffLine) => texts.date(lastDate),
    remainingDays: ({ remainingDays, remainingPart }: StaffLine) => (
      <Measured text={texts.number(remainingDays)} value={remainingPart} end={1} />
    ),
    decision: ({ decisionText }: StaffLine) => decisionText,
  };
  const addressOfLine = (line: StaffLine) =>
    line.airline ? addressOf('airlines', line.airline.id) : addressOf('players', line.player.id);
  const numberIn = (items: readonly unknown[]) => ({ number: texts.number(items.length) });
  return (
    <Stack>
      <Title
        text={texts.numberOf(number, 'oneItemOn', 'numberOfItemsOn', { date: texts.date(date) })}
      >
        {title}
      </Title>
      <Panel title={label('decisions', numberIn(decisions))}>
        <List id="decisions" items={decisions} values={values} addressOf={addressOfLine} />
      </Panel>
      <Panel title={label('corrections', numberIn(corrections))}>
        <List id="corrections" items={corrections} values={values} addressOf={addressOfLine} />
      </Panel>
      <Panel title={label('dataReport', numberIn(report))}>
        <List
          id="dataReport"
          items={report}
          values={{ record: ({ path }) => path, problem: ({ message }) => message }}
        />
      </Panel>
    </Stack>
  );
}
