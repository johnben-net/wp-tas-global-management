// All airlines in the sequence of their ratings.
import { useState } from 'react';
import {
  choicesOfAirlines,
  filterAirlines,
  listAirlines,
  NO_AIRLINE_FILTER,
  partsOfList,
} from '../../model/airline-list.ts';
import { List } from '../assemblies/list.tsx';
import { useValues } from '../assemblies/values.tsx';
import { type PageProps, useDashboard } from '../dashboard.ts';
import { Choices } from '../parts/choices.tsx';
import { TextField } from '../parts/field.tsx';
import { Filters } from '../parts/filters.tsx';
import { Keys } from '../parts/keys.tsx';
import { Panel } from '../parts/panel.tsx';
import { Stack } from '../parts/stack.tsx';
import { Title } from '../parts/title.tsx';

export function Page({ title }: PageProps) {
  const { open, label, addressOf, texts } = useDashboard();
  const { airlineName, sign, condition, country, player, tier, fleetSize, hubs, formDate } =
    useValues();
  const [filter, setFilter] = useState(NO_AIRLINE_FILTER);
  const all = listAirlines(open);
  const shown = filterAirlines(all, filter);
  const { isOnAllPages } = filter;
  const parts = partsOfList(open);
  const numberIn = (part: boolean) =>
    texts.number(filterAirlines(all, { ...NO_AIRLINE_FILTER, isOnAllPages: part }).length);

  return (
    <Stack>
      <Title text={texts.numberOf(shown.length, 'oneAirline', 'numberOfAirlines')}>{title}</Title>
      <Filters
        first={
          <>
            <Keys
              label={label('status')}
              items={parts.map((part) => ({
                value: part.value,
                label: `${part.label} ${numberIn(part.value)}`,
              }))}
              selected={isOnAllPages}
              onSelect={(value) => setFilter({ ...filter, isOnAllPages: value })}
            />
            <TextField
              label={label('findAirline')}
              value={filter.text}
              onChange={(text) => setFilter({ ...filter, text })}
            />
          </>
        }
      >
        <Choices
          items={choicesOfAirlines(open, all)}
          selected={filter.selected}
          onChange={(selected) => setFilter({ ...filter, selected })}
        />
      </Filters>
      <Panel title={parts.find(({ value }) => value === isOnAllPages)?.label ?? title}>
        <List
          id={isOnAllPages ? 'airlines' : 'otherAirlines'}
          items={shown}
          total={all.length}
          values={{
            sign,
            condition,
            name: airlineName,
            country,
            player,
            tier,
            fleetSize,
            hubs,
            formDate,
            codes: ({ codes }) => codes ?? label('notGiven'),
            statusFrom: ({ status }) =>
              status ? `${status.label} ${texts.date(status.startDate)}` : label('notGiven'),
          }}
          addressOf={({ id }) => addressOf('airlines', id)}
        />
      </Panel>
    </Stack>
  );
}
