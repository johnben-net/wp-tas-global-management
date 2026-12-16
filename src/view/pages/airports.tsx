// The hubs of all airlines, with their congestion and the shares of the airlines.
import { useState } from 'react';
import {
  AIRPORT_SEQUENCES,
  type AirportItem,
  choicesOfAirports,
  filterAirports,
  groupAirports,
  listAirports,
} from '../../model/airport-list.ts';
import { creditsOf } from '../../model/credits.ts';
import { changeGroup } from '../../model/groups.ts';
import { type PageProps, useDashboard } from '../dashboard.ts';
import { AirlineNames } from '../parts/airline-names.tsx';
import { Choices } from '../parts/choices.tsx';
import { Congestion } from '../parts/congestion.tsx';
import { Credits } from '../parts/credits.tsx';
import { ListField, TextField } from '../parts/field.tsx';
import { Filters } from '../parts/filters.tsx';
import { Groups } from '../parts/groups.tsx';
import { endOf } from '../parts/meter.tsx';
import { Panel } from '../parts/panel.tsx';
import { Stack } from '../parts/stack.tsx';
import { type Column, Table } from '../parts/table.tsx';
import { Title } from '../parts/title.tsx';
import { useTexts } from '../texts.ts';

export function Page({ title }: PageProps) {
  const { open, label, limit, addressOf } = useDashboard();
  const texts = useTexts();
  const [filter, setFilter] = useState({
    text: '',
    selected: {},
    removed: {},
    sequenceId: AIRPORT_SEQUENCES[0]?.id ?? '',
  });
  const all = listAirports(open);
  const shown = filterAirports(all, filter);
  const end = endOf(all.map(({ congestion }) => congestion));

  const columns: readonly Column<AirportItem>[] = [
    {
      id: 'airport',
      label: label('airport'),
      type: 'rest',
      onNarrow: 'main',
      show: ({ id, label: name }) => `${id} ${name}`,
    },
    {
      id: 'country',
      label: label('country'),
      type: 'text',
      onNarrow: 'line',
      isLessImportant: true,
      show: ({ country }) => country?.label ?? label('notGiven'),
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
      onNarrow: 'hidden',
      isLessImportant: true,
      show: ({ dailyMovements }) => texts.number(dailyMovements),
    },
    {
      id: 'capacity',
      label: label('capacity'),
      type: 'number',
      onNarrow: 'part',
      needsLabel: true,
      show: ({ dailyCapacity }) => texts.number(dailyCapacity),
    },
    {
      id: 'congestion',
      label: label('congestion'),
      type: 'text',
      onNarrow: 'line',
      show: (airport) => <Congestion item={airport} end={end} percent={texts.percent} />,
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
        text={label(shown.length === 1 ? 'oneAirport' : 'numberOfAirports', {
          number: texts.number(shown.length),
        })}
      >
        {title}
      </Title>
      <Filters
        label={label('filters')}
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
        <ListField
          label={label('sequence')}
          items={AIRPORT_SEQUENCES.map(({ id }) => ({ id, label: label(id) }))}
          value={filter.sequenceId}
          onChange={(sequenceId) => setFilter({ ...filter, sequenceId })}
        />
        {groupAirports(open, all, filter.removed).map((property) => (
          <Groups
            key={property.id}
            property={property}
            onChange={(...change) =>
              setFilter({ ...filter, removed: changeGroup(filter.removed, ...change) })
            }
          />
        ))}
      </Filters>
      <Panel title={label('hubs')}>
        <Table
          columns={columns}
          items={shown}
          empty={label(all.length === 0 ? 'emptyRegister' : 'noAirports')}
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
