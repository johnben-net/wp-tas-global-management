import type { AirlinePage } from '../../../model/airline-page.ts';
import { useLabel } from '../../labels.ts';
import { Facts } from '../../parts/facts.tsx';
import { Figures } from '../../parts/figures.tsx';
import { Panel } from '../../parts/panel.tsx';
import { Stack } from '../../parts/stack.tsx';
import { useTexts } from '../../texts.ts';

export function Profile({ page }: { readonly page: AirlinePage }) {
  const label = useLabel();
  const texts = useTexts();
  const { totals, airline } = page;
  const figures = [
    { label: label('fleetSize'), total: totals.fleetSize },
    { label: label('movements'), total: totals.movements },
    { label: label('routes'), total: totals.routes },
  ].map((item) => ({
    label: item.label,
    value: texts.number(item.total.after),
    text: texts.totalChange(item.total),
  }));
  const facts = [
    { label: label('flightsForEachAircraft'), value: texts.decimal(page.flightsForEachAircraft) },
    { label: label('flightsForEachRoute'), value: texts.decimal(page.flightsForEachRoute) },
    ...(airline.country === null
      ? []
      : [
          {
            label: label('shareOfCountry', { country: airline.country.label }),
            value: texts.percent(page.countryShare),
          },
        ]),
  ];
  return (
    <Panel title={label('profile')}>
      <Stack>
        <Figures items={figures} />
        <Facts items={facts} />
      </Stack>
    </Panel>
  );
}
