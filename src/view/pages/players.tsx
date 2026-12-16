// All players, with their tiers and their airlines. The address can contain the identifier of a player.
import { useEffect, useMemo, useState } from 'react';
import {
  choicesOfPlayers,
  filterOfPlayer,
  filterPlayers,
  listPlayers,
} from '../../model/player-list.ts';
import { find } from '../../model/register.ts';
import { List } from '../assemblies/list.tsx';
import { useValues } from '../assemblies/values.tsx';
import { type NameOfItem, type PageProps, useDashboard } from '../dashboard.ts';
import { AirlineNames } from '../parts/airline-names.tsx';
import { Choices } from '../parts/choices.tsx';
import { TextField } from '../parts/field.tsx';
import { Filters } from '../parts/filters.tsx';
import { Panel } from '../parts/panel.tsx';
import { Stack } from '../parts/stack.tsx';
import { Title } from '../parts/title.tsx';

export const nameOfItem: NameOfItem = ({ register }, id) =>
  find(register, 'players', id)?.discordName;

export function Page({ title, itemId, back }: PageProps) {
  const { open, label, addressOf, texts } = useDashboard();
  const { name, tier, status } = useValues();
  const all = useMemo(() => listPlayers(open), [open]);
  const [filter, setFilter] = useState(() => filterOfPlayer(all, itemId));
  // The address can change while the page is open.
  useEffect(() => setFilter(filterOfPlayer(all, itemId)), [all, itemId]);
  const shown = filterPlayers(all, filter);

  return (
    <Stack>
      <Title text={texts.numberOf(shown.length, 'onePlayer', 'numberOfPlayers')} back={back}>
        {title}
      </Title>
      <Filters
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
        <List
          id="players"
          items={shown}
          total={all.length}
          values={{
            name,
            tier,
            status,
            statusDate: ({ statusAt }) => texts.date(statusAt),
            numberOfAirlines: ({ countedAirlines, maximumAirlines }) =>
              label('numberOfMaximum', { number: countedAirlines, maximum: maximumAirlines }),
            airlines: ({ airlines }) =>
              airlines.length === 0 ? null : (
                <AirlineNames
                  items={airlines.map((airline) => ({ ...airline, label: airline.name }))}
                  textOf={(airline) => (airline.isOnAllPages ? '' : (airline.status?.label ?? ''))}
                  addressOf={({ id }) => addressOf('airlines', id)}
                />
              ),
            months: ({ months }) => texts.number(months),
          }}
        />
      </Panel>
    </Stack>
  );
}
