// The status and the tier that apply on a date.
import { entries, find, type Register, rowsOn } from './register.ts';
import { addDays, addMonths, dateOf, type Period, startOf } from './time.ts';
import type { Airline, Change, Player, StatusRow, TierRow } from './types.ts';

/** The changes on or before a date. The last one is applicable. */
export function changesUntil<T extends Change>(changes: readonly T[], date: string): T[] {
  return changes.filter(({ at }) => dateOf(at) <= date);
}

export function statusOf(
  register: Register,
  item: Player | Airline,
  date: string,
): StatusRow | undefined {
  const last = changesUntil(item.statusChanges, date).at(-1);
  return last && find(register, 'statuses', last.statusId);
}

/** The first status in the sequence that has a property, for example the first one that gets no place. */
export function firstStatus(
  register: Register,
  date: string,
  hasProperty: (status: StatusRow) => boolean,
): StatusRow | undefined {
  return rowsOn(register, 'statuses', date)
    .sort((a, b) => a.sequence - b.sequence)
    .find(hasProperty);
}

/** The status of the airline or of its player. The larger sequence number applies. */
export function applicableStatus(
  register: Register,
  airline: Airline,
  date: string,
): StatusRow | undefined {
  const player = find(register, 'players', airline.playerId);
  const ofAirline = statusOf(register, airline, date);
  const ofPlayer = player && statusOf(register, player, date);
  if (ofAirline === undefined || ofPlayer === undefined) return undefined;
  return ofPlayer.sequence > ofAirline.sequence ? ofPlayer : ofAirline;
}

/** The date when the applicable status started, for the airline or for its player. */
export function startOfStatus(register: Register, airline: Airline, date: string): string {
  const statusId = applicableStatus(register, airline, date)?.id;
  const player = find(register, 'players', airline.playerId);
  const changes = [...airline.statusChanges, ...(player?.statusChanges ?? [])];
  return startOf(
    changes.map(({ at }) => dateOf(at)),
    date,
    (on) => applicableStatus(register, airline, on)?.id === statusId,
  );
}

/** The days of a player that do not count. After `awayMonths`, the days count again. */
export function timeAwayOf(register: Register, player: Player): Period[] {
  const months = find(register, 'limits', 'awayMonths')?.value ?? 0;
  return player.timeAway.map(({ startDate, endDate }) => {
    const end = addDays(addMonths(startDate, months), 1);
    return { startDate, endDate: endDate !== null && endDate < end ? endDate : end };
  });
}

export function airlinesOf(register: Register, playerId: string): Airline[] {
  return entries(register, 'airlines')
    .map(({ value }) => value)
    .filter((airline) => airline.playerId === playerId);
}

/** The airlines that the register uses for the tier and the maximum number. */
export function countedAirlines(register: Register, playerId: string, date: string): Airline[] {
  return airlinesOf(register, playerId).filter(
    (airline) => applicableStatus(register, airline, date)?.isUsedForTier,
  );
}

export function tierOf(register: Register, player: Player, date: string): TierRow | undefined {
  const last = changesUntil(player.tierChanges, date).at(-1);
  return last && find(register, 'tiers', last.tierId);
}
