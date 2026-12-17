import type { TotalChange } from '../../../model/changes.ts';
import { useFacts } from '../../assemblies/facts.ts';
import { useDashboard } from '../../dashboard.ts';
import { Facts } from '../../parts/facts.tsx';
import { Figures } from '../../parts/figures.tsx';
import { Stack } from '../../parts/stack.tsx';
import type { ContentProps } from './content.ts';

export function Content({ page }: ContentProps) {
  const { label, texts } = useDashboard();
  const country = page.airline.country?.label;
  const figureOf = (total: TotalChange) => ({
    value: texts.number(total.after),
    text: texts.totalChange(total),
  });
  const totals = useFacts('totals', page.totals, {
    fleetSize: ({ fleetSize }) => figureOf(fleetSize),
    movements: ({ movements }) => figureOf(movements),
    routes: ({ routes }) => figureOf(routes),
  });
  const facts = useFacts(
    'profile',
    page,
    {
      flights: (item) => texts.number(item.flights === null ? null : Math.round(item.flights)),
      flightsForEachAircraft: (item) => texts.decimal(item.flightsForEachAircraft),
      flightsForEachRoute: (item) => texts.decimal(item.flightsForEachRoute),
      shareOfCountry: (item) => (country ? texts.percent(item.countryShare) : null),
    },
    { country: country ?? label('notGiven') },
  );
  return (
    <Stack>
      <Figures items={totals.map(({ label: name, value }) => ({ label: name, ...value }))} />
      <Facts items={facts} />
    </Stack>
  );
}
