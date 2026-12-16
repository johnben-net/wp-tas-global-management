// The hubs of all airlines, with their congestion and the shares of the airlines.
import { useState } from 'react';
import {
  AIRPORT_SEQUENCES,
  choicesOfAirports,
  filterAirports,
  groupAirports,
  listAirports,
} from '../../model/airport-list.ts';
import { Groups } from '../assemblies/groups.tsx';
import { List } from '../assemblies/list.tsx';
import { Sources } from '../assemblies/sources.tsx';
import { useValues } from '../assemblies/values.tsx';
import { type PageProps, useDashboard } from '../dashboard.ts';
import { Choices } from '../parts/choices.tsx';
import { Congestion } from '../parts/congestion.tsx';
import { TextField } from '../parts/field.tsx';
import { Filters } from '../parts/filters.tsx';
import { endOf } from '../parts/meter.tsx';
import { Panel } from '../parts/panel.tsx';
import { Sequence } from '../parts/sequence.tsx';
import { Stack } from '../parts/stack.tsx';
import { Title } from '../parts/title.tsx';

export function Page({ title }: PageProps) {
  const { open, label, addressOf, texts } = useDashboard();
  const { airport, country, movements, realMovements, capacity, airlines } = useValues();
  const [filter, setFilter] = useState({
    text: '',
    selected: {},
    removed: {},
    sequenceId: AIRPORT_SEQUENCES[0]?.id ?? '',
  });
  const all = listAirports(open);
  const shown = filterAirports(open, all, filter);
  const end = endOf(all.map(({ congestion }) => congestion));

  return (
    <Stack>
      <Title text={texts.numberOf(shown.length, 'oneAirport', 'numberOfAirports')}>{title}</Title>
      <Filters
        first={
          <TextField
            label={label('findAirport')}
            value={filter.text}
            onChange={(text) => setFilter({ ...filter, text })}
          />
        }
      >
        <Choices
          items={choicesOfAirports(open, all)}
          selected={filter.selected}
          onChange={(selected) => setFilter({ ...filter, selected })}
        />
        <Sequence
          items={AIRPORT_SEQUENCES}
          value={filter.sequenceId}
          onChange={(sequenceId) => setFilter({ ...filter, sequenceId })}
        />
        <Groups
          properties={groupAirports(open, all, filter.removed)}
          removed={filter.removed}
          onChange={(removed) => setFilter({ ...filter, removed })}
        />
      </Filters>
      <Panel title={label('hubs')}>
        <List
          id="airports"
          items={shown}
          total={all.length}
          values={{
            airport,
            country,
            movements,
            realMovements,
            capacity,
            congestion: (item) => <Congestion item={item} end={end} percent={texts.percent} />,
            airlines,
          }}
          addressOf={({ id }) => addressOf('airports', id)}
        />
      </Panel>
      <Sources items={all} />
    </Stack>
  );
}
