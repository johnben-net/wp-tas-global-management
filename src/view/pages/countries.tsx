// The countries of the airlines, with their share of the movements in the real world.
import { useState } from 'react';
import {
  COUNTRY_SEQUENCES,
  type CountryItem,
  filterCountries,
  listCountries,
} from '../../model/country-list.ts';
import { creditsOf } from '../../model/credits.ts';
import { type PageProps, useDashboard } from '../dashboard.ts';
import { AirlineNames } from '../parts/airline-names.tsx';
import { Credits } from '../parts/credits.tsx';
import { ListField, TextField } from '../parts/field.tsx';
import { Filters } from '../parts/filters.tsx';
import { Measured } from '../parts/measured.tsx';
import { endOf } from '../parts/meter.tsx';
import { Panel } from '../parts/panel.tsx';
import { Stack } from '../parts/stack.tsx';
import { type Column, Table } from '../parts/table.tsx';
import { Title } from '../parts/title.tsx';
import { useTexts } from '../texts.ts';

export function Page({ title }: PageProps) {
  const { open, label, limit, addressOf } = useDashboard();
  const texts = useTexts();
  const [filter, setFilter] = useState({ text: '', sequenceId: COUNTRY_SEQUENCES[0]?.id ?? '' });
  const all = listCountries(open);
  const shown = filterCountries(all, filter);
  const end = endOf(all.map(({ share }) => share));

  const columns: readonly Column<CountryItem>[] = [
    {
      id: 'country',
      label: label('country'),
      type: 'name',
      onNarrow: 'main',
      show: ({ label: name }) => name,
    },
    {
      id: 'movements',
      label: label('movements'),
      type: 'number',
      onNarrow: 'part',
      needsLabel: true,
      show: ({ movements }) => texts.number(movements),
    },
    {
      id: 'realMovements',
      label: label('realMovements'),
      type: 'number',
      onNarrow: 'part',
      needsLabel: true,
      show: ({ dailyMovements }) => texts.number(dailyMovements),
    },
    {
      id: 'share',
      label: label('share'),
      type: 'text',
      onNarrow: 'line',
      show: ({ share }) => <Measured text={texts.percent(share)} value={share} end={end} />,
    },
    {
      id: 'airlines',
      label: label('airlines'),
      type: 'rest',
      onNarrow: 'line',
      show: ({ airlines }) => (
        <AirlineNames items={airlines} textOf={({ share }) => texts.share(share)} />
      ),
    },
  ];
  return (
    <Stack>
      <Title
        text={label(shown.length === 1 ? 'oneCountry' : 'numberOfCountries', {
          number: texts.number(shown.length),
        })}
      >
        {title}
      </Title>
      <Filters
        label={label('filters')}
        first={
          <TextField
            label={label('findCountry')}
            value={filter.text}
            onChange={(text) => setFilter({ ...filter, text })}
          />
        }
      >
        <ListField
          label={label('sequence')}
          items={COUNTRY_SEQUENCES.map(({ id }) => ({ id, label: label(id) }))}
          value={filter.sequenceId}
          onChange={(sequenceId) => setFilter({ ...filter, sequenceId })}
        />
      </Filters>
      <Panel title={title}>
        <Table
          columns={columns}
          items={shown}
          empty={label(all.length === 0 ? 'emptyRegister' : 'noCountries')}
          narrow="tablet"
          addressOf={({ id }) => addressOf('map', id)}
          steps={{
            rows: limit('listRows'),
            label: (added) => label('showMore', { added, number: texts.number(shown.length) }),
          }}
        />
      </Panel>
      {all.length > 0 && (
        <Panel title={label('sources')}>
          <Credits
            items={creditsOf(
              open.register,
              all.flatMap(({ sourceIds }) => sourceIds),
            )}
          />
        </Panel>
      )}
    </Stack>
  );
}
