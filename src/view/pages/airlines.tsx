// All airlines in the sequence of their ratings.
import { useState } from 'react';
import {
  type AirlineFilter,
  type AirlineItem,
  choicesOf,
  filterAirlines,
  listAirlines,
  partsOfList,
} from '../../model/airline-list.ts';
import { type PageProps, useDashboard } from '../dashboard.ts';
import { ListField, TextField } from '../parts/field.tsx';
import { Filters } from '../parts/filters.tsx';
import { Keys } from '../parts/keys.tsx';
import { Panel } from '../parts/panel.tsx';
import { Condition, Sign } from '../parts/sign.tsx';
import { Stack } from '../parts/stack.tsx';
import { type Column, Table } from '../parts/table.tsx';
import { Title } from '../parts/title.tsx';
import { useTexts } from '../texts.ts';

const FIRST_FILTER: AirlineFilter = { text: '', isOnAllPages: true, selected: {} };

export function Page({ title }: PageProps) {
  const { open, label, limit, addressOf } = useDashboard();
  const texts = useTexts();
  const [filter, setFilter] = useState(FIRST_FILTER);
  const all = listAirlines(open);
  const shown = filterAirlines(all, filter);
  const { isOnAllPages } = filter;
  const parts = partsOfList(open);
  const numberIn = (part: boolean) =>
    texts.number(filterAirlines(all, { ...FIRST_FILTER, isOnAllPages: part }).length);

  const columns: readonly Column<AirlineItem>[] = [
    {
      id: 'sign',
      label: label('rating'),
      type: 'symbol',
      onNarrow: 'start',
      show: ({ sign }) => <Sign sign={sign} />,
    },
    {
      id: 'condition',
      label: label('condition'),
      labelIsHidden: true,
      type: 'code',
      onNarrow: 'line',
      show: ({ sign }) =>
        isOnAllPages && sign.condition !== 'correct' ? <Condition sign={sign} /> : null,
    },
    {
      id: 'name',
      label: label('airline'),
      type: 'name',
      onNarrow: 'main',
      show: ({ name }) => name,
    },
    {
      id: 'codes',
      label: label('codes'),
      type: 'code',
      onNarrow: 'hidden',
      isLessImportant: true,
      show: ({ codes }) => codes ?? label('notGiven'),
    },
    {
      id: 'country',
      label: label('country'),
      type: 'text',
      onNarrow: 'part',
      show: ({ country }) => country?.label ?? label('notGiven'),
    },
    {
      id: 'player',
      label: label('player'),
      type: 'code',
      onNarrow: 'part',
      show: ({ player }) => player,
    },
    {
      id: 'tier',
      label: label('tier'),
      type: 'text',
      onNarrow: 'hidden',
      isLessImportant: true,
      show: ({ tier }) => tier?.label ?? label('notGiven'),
    },
    {
      id: 'fleet',
      label: label('fleet'),
      type: 'number',
      onNarrow: 'hidden',
      show: ({ fleetSize }) => texts.number(fleetSize),
    },
    {
      id: 'hubs',
      label: label('hubs'),
      type: 'rest',
      onNarrow: 'line',
      show: ({ hubs }) => hubs.map(({ id }) => id).join(' '),
    },
    isOnAllPages
      ? {
          id: 'date',
          label: label('formDate'),
          type: 'date',
          onNarrow: 'hidden',
          show: ({ sentAt }) => texts.date(sentAt),
        }
      : {
          id: 'status',
          label: label('status'),
          type: 'date',
          onNarrow: 'line',
          show: ({ status }) =>
            status ? `${status.label} ${texts.date(status.startDate)}` : label('notGiven'),
        },
  ];

  return (
    <Stack>
      <Title
        text={label(shown.length === 1 ? 'oneAirline' : 'numberOfAirlines', {
          number: texts.number(shown.length),
        })}
      >
        {title}
      </Title>
      <Filters
        label={label('filters')}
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
        {choicesOf(all).map(({ id, items }) => (
          <ListField
            key={id}
            label={label(id)}
            all={label('all')}
            items={items}
            value={filter.selected[id] ?? ''}
            onChange={(itemId) =>
              setFilter({ ...filter, selected: { ...filter.selected, [id]: itemId } })
            }
          />
        ))}
      </Filters>
      <Panel title={parts.find(({ value }) => value === isOnAllPages)?.label ?? title}>
        <Table
          columns={columns}
          items={shown}
          empty={label(all.length === 0 ? 'emptyRegister' : 'noAirlines')}
          narrow="tablet"
          addressOf={({ id }) => addressOf('airline', id)}
          steps={{
            rows: limit('listRows'),
            label: (added) => label('showMore', { added, number: texts.number(shown.length) }),
          }}
        />
      </Panel>
    </Stack>
  );
}
