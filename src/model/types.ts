// The types of the rows and records. The schemas check that the data agrees with them.

export interface Row {
  readonly id: string;
  readonly label: string;
  readonly startDate: string;
  readonly endDate: string | null;
}

export interface FormRow extends Row {
  readonly type: string;
  readonly use: string;
  readonly necessary: boolean;
}

export interface AreaRow extends Row {
  readonly examine: string;
  readonly needsPreviousSubmission: boolean;
}

export interface LetterRow extends Row {
  readonly sequence: number;
  readonly definition: string;
  readonly sufficientForClipper: boolean;
  readonly sufficientForNewAirline: boolean;
  readonly color: string;
}

export interface StatusRow extends Row {
  readonly sequence: number;
  readonly getsPlace: boolean;
  readonly isInShares: boolean;
  readonly isUsedForTier: boolean;
  readonly location: string;
  readonly color: string;
}

export interface TierRow extends Row {
  readonly sequence: number;
  readonly maximumAirlines: number;
  readonly ratingsMustBeSufficient: boolean;
  readonly activeMonths: number;
  readonly condition: string | null;
  readonly color: string;
}

export interface LimitRow extends Row {
  readonly value: number;
  readonly unit: string;
}

export interface CountryRow extends Row {
  readonly departuresInYear: number | null;
}

export interface AirportRow extends Row {
  readonly countryId: string;
  readonly dailyCapacity: number | null;
}

export interface StaffRow extends Row {
  readonly discordName: string;
  readonly gitHubAccount: string;
  readonly playerId: string | null;
  readonly isOwner: boolean;
}

export interface Change {
  readonly at: string;
  readonly staffId: string;
  readonly cause: string;
}

export interface StatusChange extends Change {
  readonly statusId: string;
}

export interface TierChange extends Change {
  readonly tierId: string;
}

export interface Item {
  readonly id: string;
}

export interface Player extends Item {
  readonly discordName: string;
  readonly startDate: string;
  readonly statusChanges: readonly StatusChange[];
  readonly tierChanges: readonly TierChange[];
  readonly timeAway: readonly { readonly startDate: string; readonly endDate: string | null }[];
}

export interface Airline extends Item {
  readonly playerId: string;
  readonly startDate: string;
  readonly statusChanges: readonly StatusChange[];
}

export interface Submission extends Item {
  readonly airlineId: string;
  readonly sentAt: string;
  readonly staffId: string;
  readonly answers: Readonly<Record<string, unknown>>;
}

export interface Evaluation extends Item {
  readonly submissionId: string;
  readonly acceptedAt: string;
  readonly staffId: string;
  readonly areas: readonly {
    readonly areaId: string;
    readonly letterId: string;
    readonly cause: string;
  }[];
  readonly letter: { readonly letterId: string; readonly cause: string };
  readonly position: { readonly afterAirlineId: string | null; readonly cause: string };
}

export interface Audit extends Item {
  readonly airlineId: string;
  readonly startedAt: string;
  readonly result: { readonly at: string } | null;
}

export interface Alliance extends Item {
  readonly name: string;
  readonly playerId: string;
}

export interface RecordKinds {
  readonly players: Player;
  readonly airlines: Airline;
  readonly submissions: Submission;
  readonly evaluations: Evaluation;
  readonly audits: Audit;
  readonly alliances: Alliance;
}

export interface TableKinds {
  readonly form: FormRow;
  readonly areas: AreaRow;
  readonly letters: LetterRow;
  readonly statuses: StatusRow;
  readonly tiers: TierRow;
  readonly limits: LimitRow;
  readonly staff: StaffRow;
}

export interface WorldKinds {
  readonly countries: CountryRow;
  readonly airports: AirportRow;
}

export type Kinds = RecordKinds & TableKinds & WorldKinds;

/** The location of each file from the top folder, and its text. */
export type Files = ReadonlyMap<string, string>;

export interface Problem {
  readonly path: string;
  readonly message: string;
}
