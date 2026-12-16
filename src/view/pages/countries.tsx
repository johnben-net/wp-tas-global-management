// The countries of the airlines, with their share of the movements in the real world.
import { useState } from 'react';
import { COUNTRY_SEQUENCES, filterCountries, listCountries } from '../../model/country-list.ts';
import { List } from '../assemblies/list.tsx';
import { Sources } from '../assemblies/sources.tsx';
import { useValues } from '../assemblies/values.tsx';
import { type PageProps, useDashboard } from '../dashboard.ts';
import { TextField } from '../parts/field.tsx';
import { Filters } from '../parts/filters.tsx';
import { Measured } from '../parts/measured.tsx';
import { endOf } from '../parts/meter.tsx';
import { Panel } from '../parts/panel.tsx';
import { Sequence } from '../parts/sequence.tsx';
import { Stack } from '../parts/stack.tsx';
import { Title } from '../parts/title.tsx';

export function Page({ title }: PageProps) {
  const { open, label, addressOf, texts } = useDashboard();
  const { name, movements, realMovements, airlines } = useValues();
  const [filter, setFilter] = useState({ text: '', sequenceId: COUNTRY_SEQUENCES[0]?.id ?? '' });
  const all = listCountries(open);
  const shown = filterCountries(open, all, filter);
  const end = endOf(all.map(({ share }) => share));

  return (
    <Stack>
      <Title text={texts.numberOf(shown.length, 'oneCountry', 'numberOfCountries')}>{title}</Title>
      <Filters
        first={
          <TextField
            label={label('findCountry')}
            value={filter.text}
            onChange={(text) => setFilter({ ...filter, text })}
          />
        }
      >
        <Sequence
          items={COUNTRY_SEQUENCES}
          value={filter.sequenceId}
          onChange={(sequenceId) => setFilter({ ...filter, sequenceId })}
        />
      </Filters>
      <Panel title={title}>
        <List
          id="countries"
          items={shown}
          total={all.length}
          values={{
            name,
            movements,
            realMovements,
            share: ({ share }) => <Measured text={texts.percent(share)} value={share} end={end} />,
            airlines,
          }}
          addressOf={({ id }) => addressOf('countries', id)}
        />
      </Panel>
      <Sources items={all} />
    </Stack>
  );
}
