// All players, with their tiers and their airlines. The address can contain the identifier of a player.
import { useEffect, useMemo, useState } from 'react';
import {
  choicesOfPlayers,
  filterOfPlayer,
  filterPlayers,
  listPlayers,
  type PlayerItem,
} from '../../model/player-list.ts';
import { type PageProps, useDashboard } from '../dashboard.ts';
import { AirlineNames } from '../parts/airline-names.tsx';
import { Choices } from '../parts/choices.tsx';
import { TextField } from '../parts/field.tsx';
import { Filters } from '../parts/filters.tsx';
import { Marked } from '../parts/marked.tsx';
import { Panel } from '../parts/panel.tsx';
import { Stack } from '../parts/stack.tsx';
import { type Column, Table } from '../parts/table.tsx';
import { Title } from '../parts/title.tsx';
import { useTexts } from '../texts.ts';

export function Page({ title, itemId }: PageProps) {
  const { open, label, limit, addressOf } = useDashboard();
  const texts = useTexts();
  const all = useMemo(() => listPlayers(open), [open]);
  const [filter, setFilter] = useState(() => filterOfPlayer(all, itemId));
  // The address can change while the page is open.
  useEffect(() => setFilter(filterOfPlayer(all, itemId)), [all, itemId]);
  const shown = filterPlayers(all, filter);

  const columns: readonly Column<PlayerItem>[] = [
    {
      id: 'player',
      label: label('player'),
      type: 'name',
      onNarrow: 'main',
      show: ({ label: name }) => name,
    },
    {
      id: 'tier',
      label: label('tier'),
      type: 'name',
      onNarrow: 'end',
      show: ({ tier }) => tier?.label ?? label('notGiven'),
    },
    {
      id: 'status',
      label: label('status'),
      type: 'code',
      onNarrow: 'part',
      show: ({ status }) =>
        status ? <Marked as={status.function}>{status.label}</Marked> : label('notGiven'),
    },
    {
      id: 'from',
      label: label('from'),
      type: 'date',
      onNarrow: 'hidden',
      show: ({ statusAt }) => texts.date(statusAt),
    },
    {
      id: 'number',
      label: label('airlines'),
      type: 'code',
      onNarrow: 'line',
      needsLabel: true,
      show: ({ countedAirlines, maximumAirlines }) =>
        label('numberOfMaximum', { number: countedAirlines, maximum: maximumAirlines }),
    },
    {
      id: 'names',
      label: label('airlineNames'),
      labelIsHidden: true,
      type: 'rest',
      onNarrow: 'line',
      show: ({ airlines }) =>
        airlines.length === 0 ? null : (
          <AirlineNames
            items={airlines.map((airline) => ({ ...airline, label: airline.name }))}
            textOf={({ status, isOnAllPages }) => (isOnAllPages ? '' : (status?.label ?? ''))}
            addressOf={({ id }) => addressOf('airline', id)}
          />
        ),
    },
    {
      id: 'months',
      label: label('months'),
      type: 'number',
      onNarrow: 'part',
      needsLabel: true,
      show: ({ months }) => texts.number(months),
    },
  ];

  return (
    <Stack>
      <Title
        text={label(shown.length === 1 ? 'onePlayer' : 'numberOfPlayers', {
          number: texts.number(shown.length),
        })}
      >
        {title}
      </Title>
      <Filters
        label={label('filters')}
        first={
          <TextField
            label={label('findPlayer')}
            value={filter.text}
            onChange={(text) => setFilter({ ...filter, text, playerId: '' })}
          />
        }
      >
        <Choices
          items={choicesOfPlayers(open, all)}
          selected={filter.selected}
          onChange={(selected) => setFilter({ ...filter, selected })}
        />
      </Filters>
      <Panel title={title}>
        <Table
          columns={columns}
          items={shown}
          empty={label(all.length === 0 ? 'noPlayersInRegister' : 'noPlayers')}
          narrow="tablet"
          steps={{
            rows: limit('listRows'),
            label: (added) => label('showMore', { added, number: texts.number(shown.length) }),
          }}
        />
      </Panel>
    </Stack>
  );
}
