// The values of one airline that the lists and the pages show, for example its name and its rating.
import { type Mark, markOf, type Named, nameOf } from './names.ts';
import type { RatingCondition } from './ratings.ts';
import { find } from './register.ts';
import type { AirlineResult, OpenRegister } from './results.ts';
import { applicableStatus, startOfStatus } from './status.ts';
import { codesIn } from './submissions.ts';

/** The letter and the place. The letter is empty if the airline is UNRATED. */
export interface Sign {
  readonly letter: Mark | null;
  readonly place: number | null;
  readonly condition: RatingCondition;
}

export interface AirlineItem {
  readonly id: string;
  readonly name: string;
  readonly codes: string | null;
  readonly country: Named | null;
  readonly player: Named;
  readonly tier: Named | null;
  readonly fleetSize: number | null;
  readonly routes: number | null;
  readonly hubs: readonly Named[];
  readonly sentAt: string | null;
  readonly status: (Mark & { readonly startDate: string }) | null;
  readonly isOnAllPages: boolean;
  readonly sign: Sign;
}

/** The last evaluated form applies. If there is no evaluation, the page shows the new form. */
export function profileOf({ profile, newProfile }: AirlineResult) {
  return profile ?? newProfile;
}

export function nameOfAirline({ results }: OpenRegister, id: string): string | undefined {
  const airline = results.airlines.get(id);
  return airline && (profileOf(airline)?.name ?? id);
}

export function describeAirline(open: OpenRegister, airline: AirlineResult): AirlineItem {
  const { register, results } = open;
  const { id, playerId, rating } = airline;
  const profile = profileOf(airline);
  const submission = profile && find(register, 'submissions', profile.submissionId);
  const record = find(register, 'airlines', id);
  const status = record && applicableStatus(register, record, results.date);
  const player = results.players.get(playerId);
  const letter = rating.letterId === null ? undefined : find(register, 'letters', rating.letterId);
  return {
    id,
    name: nameOfAirline(open, id) ?? id,
    codes: submission ? codesIn(register, submission) : null,
    country: profile?.countryId ? nameOf(register, 'countries', profile.countryId) : null,
    player: { id: playerId, label: player?.discordName ?? playerId },
    tier: player?.tierId ? nameOf(register, 'tiers', player.tierId) : null,
    fleetSize: profile?.fleetSize ?? null,
    routes: profile?.routes ?? null,
    hubs: (profile?.hubs ?? []).map(({ airportId }) => nameOf(register, 'airports', airportId)),
    sentAt: profile?.sentAt ?? null,
    status:
      record && status
        ? { ...markOf(status), startDate: startOfStatus(register, record, results.date) }
        : null,
    isOnAllPages: status?.isOnAllPages ?? false,
    sign: {
      letter: letter ? markOf(letter) : null,
      place: rating.place,
      condition: rating.condition,
    },
  };
}
