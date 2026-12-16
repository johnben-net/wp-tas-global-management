// The players as a list shows them: their tiers, their airlines, and the filters of the list.
import { type AirlineItem, listAirlines } from './airline-list.ts';
import { type Choice, choicesOf, isSelected, type Selected } from './choices.ts';
import type { Property } from './groups.ts';
import { type Mark, markOf, type Named, nameOf } from './names.ts';
import { entries, find } from './register.ts';
import type { OpenRegister } from './results.ts';
import { hasWords } from './search.ts';
import { changesUntil } from './status.ts';

export interface PlayerItem extends Named {
  readonly tier: Named | null;
  readonly status: Mark | null;
  /** All airlines of the player, in the sequence of their ratings. */
  readonly airlines: readonly AirlineItem[];
  /** The number of airlines that the register uses for the tier. */
  readonly countedAirlines: number;
  readonly maximumAirlines: number;
  /** The complete months in the role-play. */
  readonly months: number;
  /** The time when the status started. */
  readonly statusAt: string | null;
}

/** To add a list from which a person can select, add one item here. The page finds it. */
const PROPERTIES: readonly Property<PlayerItem>[] = [
  {
    id: 'tier',
    valueIn: ({ tier }) => tier,
    valuesFrom: ({ register }) =>
      entries(register, 'tiers')
        .map(({ value }) => value)
        .sort((a, b) => b.sequence - a.sequence),
  },
  {
    id: 'status',
    valueIn: ({ status }) => status,
    valuesFrom: ({ register }) =>
      entries(register, 'statuses')
        .map(({ value }) => value)
        .sort((a, b) => a.sequence - b.sequence),
  },
];

/** The position of a player who has no status on this date. */
const LAST = Number.MAX_SAFE_INTEGER;

/** The ACTIVE players are first, and then the players with the highest tier. */
export function listPlayers(open: OpenRegister): PlayerItem[] {
  const { register, results } = open;
  const airlines = Map.groupBy(listAirlines(open), ({ player }) => player.id);
  const startOf = (id: string) =>
    changesUntil(find(register, 'players', id)?.statusChanges ?? [], results.date).at(-1)?.at ??
    null;
  return [...results.players.values()]
    .map((player) => ({
      player,
      status: player.statusId === null ? undefined : find(register, 'statuses', player.statusId),
      tier: player.tierId === null ? undefined : find(register, 'tiers', player.tierId),
    }))
    .sort(
      (a, b) =>
        (a.status?.sequence ?? LAST) - (b.status?.sequence ?? LAST) ||
        (b.tier?.sequence ?? 0) - (a.tier?.sequence ?? 0) ||
        a.player.discordName.localeCompare(b.player.discordName),
    )
    .map(({ player, status }) => ({
      id: player.id,
      label: player.discordName,
      tier: player.tierId === null ? null : nameOf(register, 'tiers', player.tierId),
      status: status ? markOf(status) : null,
      airlines: airlines.get(player.id) ?? [],
      countedAirlines: player.countedAirlines.length,
      maximumAirlines: player.maximumAirlines,
      months: player.months,
      statusAt: startOf(player.id),
    }));
}

export function choicesOfPlayers(open: OpenRegister, players: readonly PlayerItem[]): Choice[] {
  return choicesOf(open, PROPERTIES, players);
}

export interface PlayerFilter {
  readonly text: string;
  /** If this identifier is not empty, only this player is in the list. The text then has no function. */
  readonly playerId: string;
  readonly selected: Selected;
}

const NO_PLAYER_FILTER: PlayerFilter = { text: '', playerId: '', selected: {} };

/** The address of the page can contain the identifier of a player. */
export function filterOfPlayer(players: readonly PlayerItem[], itemId: string): PlayerFilter {
  const player = players.find(({ id }) => id === itemId);
  return player
    ? { ...NO_PLAYER_FILTER, text: player.label, playerId: player.id }
    : NO_PLAYER_FILTER;
}

export function filterPlayers(
  players: readonly PlayerItem[],
  { text, playerId, selected }: PlayerFilter,
): PlayerItem[] {
  return players.filter(
    (player) =>
      isSelected(PROPERTIES, selected, player) &&
      (playerId === ''
        ? hasWords([player.label, ...player.airlines.map(({ name }) => name)], text)
        : player.id === playerId),
  );
}
