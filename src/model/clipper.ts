import { entries, find, type Register } from './register.ts';
import type { Airline, Player, StatusRow, TierRow } from './types.ts';

function statusOf(register: Register, item: Player | Airline): StatusRow | undefined {
  const last = item.statusChanges.at(-1);
  return last && find(register, 'statuses', last.statusId);
}

/** The status of the airline or of its player. The larger sequence number applies. */
export function applicableStatus(register: Register, airline: Airline): StatusRow | undefined {
  const player = find(register, 'players', airline.playerId);
  const ofAirline = statusOf(register, airline);
  const ofPlayer = player && statusOf(register, player);
  if (ofAirline === undefined || ofPlayer === undefined) return undefined;
  return ofPlayer.sequence > ofAirline.sequence ? ofPlayer : ofAirline;
}

/** The airlines that the register uses for the tier and the maximum number. */
export function countedAirlines(register: Register, playerId: string): Airline[] {
  return entries(register, 'airlines')
    .map(({ value }) => value)
    .filter((airline) => airline.playerId === playerId)
    .filter((airline) => applicableStatus(register, airline)?.isUsedForTier);
}

export function tierOf(register: Register, player: Player): TierRow | undefined {
  const last = player.tierChanges.at(-1);
  return last && find(register, 'tiers', last.tierId);
}
