// The Clipper conditions of each player.
import { conditionOn, type RatingCondition, type Ratings, ratingOn } from './ratings.ts';
import { entries, find, type Register } from './register.ts';
import { changesUntil, countedAirlines, statusOf, tierOf, timeAwayOf } from './status.ts';
import { appliesAt, completeMonths, dateOf, isComplete, lastDateOf, lastOf } from './time.ts';
import type { Player, TierRow } from './types.ts';

export interface CountedAirline {
  readonly airlineId: string;
  readonly letterId: string | null;
  readonly condition: RatingCondition;
  readonly isSufficient: boolean;
}

export interface TierResult {
  readonly tierId: string;
  readonly ratingsAreSufficient: boolean;
  readonly monthsAreComplete: boolean;
  /** The last date of the ACTIVE months. It is empty if the player is not ACTIVE. */
  readonly lastDateOfMonths: string | null;
}

export interface PlayerResult {
  readonly id: string;
  readonly discordName: string;
  readonly statusId: string | null;
  readonly tierId: string | null;
  /** The complete months in the role-play. */
  readonly months: number;
  readonly activeSince: string | null;
  readonly activeMonths: number;
  readonly countedAirlines: readonly CountedAirline[];
  readonly maximumAirlines: number;
  readonly ratingsAreSufficient: boolean;
  readonly canStartAirline: boolean;
  readonly possibleTierId: string | null;
  readonly tiers: readonly TierResult[];
}

export function examineAirlines(
  register: Register,
  ratings: Ratings,
  playerId: string,
  date: string,
): CountedAirline[] {
  return countedAirlines(register, playerId, date).map(({ id }) => {
    const rating = ratingOn(ratings, id, date);
    const condition = conditionOn(rating, date);
    return {
      airlineId: id,
      letterId: rating?.letter.id ?? null,
      condition,
      isSufficient: condition === 'correct' && rating?.letter.sufficientForClipper === true,
    };
  });
}

/** The start of the ACTIVE months: the last change to ACTIVE, or the last change to a lower tier. */
function activeSince(register: Register, player: Player, date: string): string | null {
  let first: string | null = null;
  for (const { statusId, at } of changesUntil(player.statusChanges, date))
    first = find(register, 'statuses', statusId)?.isUsedForTier ? (first ?? dateOf(at)) : null;
  if (first === null) return null;
  const tiers = changesUntil(player.tierChanges, date).map(({ tierId, at }) => ({
    at: dateOf(at),
    sequence: find(register, 'tiers', tierId)?.sequence ?? 0,
  }));
  const lower = tiers.findLast(
    ({ sequence }, index) => sequence < (tiers[index - 1]?.sequence ?? 0),
  );
  return lastOf(first, lower?.at ?? first);
}

function examineTiers(
  register: Register,
  player: Player,
  areSufficient: boolean,
  date: string,
): TierResult[] {
  const since = activeSince(register, player, date);
  const timeAway = timeAwayOf(register, player);
  return tiersOn(register, date).map((tier) => ({
    tierId: tier.id,
    ratingsAreSufficient: areSufficient || !tier.ratingsMustBeSufficient,
    monthsAreComplete:
      tier.activeMonths === 0 ||
      (since !== null && isComplete(since, tier.activeMonths, timeAway, date)),
    lastDateOfMonths: since && lastDateOf(since, tier.activeMonths, timeAway),
  }));
}

/** The tiers that apply on a date, from the lowest to the highest. */
export function tiersOn(register: Register, date: string): TierRow[] {
  return entries(register, 'tiers')
    .map(({ value }) => value)
    .filter((tier) => appliesAt(tier, date))
    .sort((a, b) => a.sequence - b.sequence);
}

export function examinePlayer(
  register: Register,
  ratings: Ratings,
  player: Player,
  date: string,
): PlayerResult {
  const airlines = examineAirlines(register, ratings, player.id, date);
  const areSufficient = airlines.every(({ isSufficient }) => isSufficient);
  const ratingsAreSufficient = areSufficient && airlines.length > 0;
  const tiers = examineTiers(register, player, ratingsAreSufficient, date);
  const status = statusOf(register, player, date);
  const tier = tierOf(register, player, date);
  const maximumAirlines = tier?.maximumAirlines ?? 0;
  const since = activeSince(register, player, date);
  const timeAway = timeAwayOf(register, player);
  return {
    id: player.id,
    discordName: player.discordName,
    statusId: status?.id ?? null,
    tierId: tier?.id ?? null,
    months: completeMonths(player.startDate, timeAway, date),
    activeSince: since,
    activeMonths: since === null ? 0 : completeMonths(since, timeAway, date),
    countedAirlines: airlines,
    maximumAirlines,
    ratingsAreSufficient,
    canStartAirline:
      status?.isUsedForTier === true && areSufficient && airlines.length < maximumAirlines,
    possibleTierId:
      tiers.findLast((result) => result.ratingsAreSufficient && result.monthsAreComplete)?.tierId ??
      null,
    tiers,
  };
}
