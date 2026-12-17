import type { AirportDetails } from '../../../model/airport-details.ts';
import { List } from '../../assemblies/list.tsx';
import { useDashboard } from '../../dashboard.ts';
import { Drawing } from '../../parts/drawing/drawing.tsx';
import { Section } from '../../parts/section.tsx';

type AirportRunwaysProps = Pick<AirportDetails, 'runways' | 'drawing'>;

export function AirportRunways({ runways, drawing }: AirportRunwaysProps) {
  const { label, texts } = useDashboard();
  return (
    <Section title={label('runways')}>
      {drawing && <Drawing data={drawing} />}
      <List
        id="runways"
        items={runways}
        values={{
          runway: ({ start, end }) => label('runwayName', { start, end }),
          dimensions: ({ length, width }) => {
            if (length === null) return label('notGiven');
            const values = { length: texts.number(length), width: texts.number(width) };
            return label(width === null ? 'runwayLength' : 'runwayDimensions', values);
          },
          surface: ({ surface }) => surface?.label ?? label('notGiven'),
        }}
      />
    </Section>
  );
}
