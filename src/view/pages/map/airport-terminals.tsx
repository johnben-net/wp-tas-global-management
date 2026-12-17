import type { AirportDetails } from '../../../model/airport-details.ts';
import { listOf } from '../../../model/labels.ts';
import { List } from '../../assemblies/list.tsx';
import { useDashboard } from '../../dashboard.ts';
import { Hidden } from '../../parts/hidden.tsx';
import { Inside } from '../../parts/inside.tsx';
import { Section } from '../../parts/section.tsx';
import { Words } from '../../parts/words.tsx';

type AirportTerminalsProps = Pick<AirportDetails, 'terminals'>;

export function AirportTerminals({ terminals }: AirportTerminalsProps) {
  const { label, texts } = useDashboard();
  return (
    <Section title={label('terminalsWithGates')}>
      <List
        id="terminals"
        items={terminals}
        values={{
          terminal: ({ label: name, terminal }) =>
            terminal === null ? (
              name
            ) : (
              <Inside>
                {name} <Hidden>{label('partOfTerminal', { name: terminal })}</Hidden>
              </Inside>
            ),
          gates: ({ gates, numberOfGates, isWithoutData }) => {
            if (gates.length > 0) {
              const groups = gates.map(({ first, last }) =>
                first === last ? first : label('gateGroup', { first, last }),
              );
              return <Words text={listOf(label, groups)} />;
            }
            if (numberOfGates !== null)
              return texts.numberOf(numberOfGates, 'oneGate', 'numberOfGates');
            return isWithoutData ? label('notGiven') : null;
          },
        }}
      />
    </Section>
  );
}
