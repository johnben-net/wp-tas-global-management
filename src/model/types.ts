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
  readonly help: string | null;
  readonly example: readonly string[];
}

export interface AreaRow extends Row {
  readonly examine: string;
  readonly needsPreviousSubmission: boolean;
}

/** The name of a value in a theme. A row selects it, and the theme gives its appearance. */
export type FunctionName = 'correct' | 'usual' | 'caution' | 'problem' | 'new';
export type CongestionName = 'low' | 'moderate' | 'high';

export interface LetterRow extends Row {
  readonly sequence: number;
  readonly definition: string;
  /** The airline gets this letter if this number of its areas has it. If not, it gets the next higher letter. */
  readonly areasForAirline: number;
  readonly sufficientForClipper: boolean;
  readonly sufficientForNewAirline: boolean;
  readonly function: FunctionName;
}

export interface StatusRow extends Row {
  readonly sequence: number;
  readonly getsPlace: boolean;
  readonly isInShares: boolean;
  readonly isUsedForTier: boolean;
  /** If not, only the airline page, the player page, and the filter INACTIVE show the airline. */
  readonly isOnAllPages: boolean;
  readonly isInStaffList: boolean;
  readonly function: FunctionName;
}

export interface TierRow extends Row {
  readonly sequence: number;
  readonly maximumAirlines: number;
  readonly ratingsMustBeSufficient: boolean;
  readonly activeMonths: number;
  readonly condition: string | null;
}

export interface LimitRow extends Row {
  readonly value: number;
  readonly unit: string;
}

export interface LevelRow extends Row {
  readonly sequence: number;
  /** The movements of the register are divided by this value of the airport. */
  readonly measure: 'dailyMovements' | 'dailyCapacity';
  /** The largest quotient of this level. It is empty for the highest level. */
  readonly maximum: number | null;
  readonly function: CongestionName;
}

export interface PageRow extends Row {
  readonly sequence: number;
  /** The page with the list of these items. It is empty if the page has a key at the bottom of the screen. */
  readonly parentId: string | null;
  readonly isKeyOnTelephone: boolean;
}

export interface CountryRow extends Row {
  readonly departuresInYear: number | null;
  readonly sourceId: string | null;
}

export interface AirportRow extends Row {
  readonly countryId: string;
  readonly latitude: number;
  readonly longitude: number;
  /** The daily average of the real movements. */
  readonly dailyMovements: number | null;
  /** The runways that can operate at the same time. */
  readonly runways: number | null;
  readonly sourceId: string;
  readonly movementsSourceId: string | null;
}

/** The identifier is the one of the airport. Thus, an airport has only one published capacity. */
export interface CapacityRow extends Row {
  readonly dailyCapacity: number;
  readonly sourceId: string;
}

export interface SourceRow extends Row {
  readonly url: string;
  /** The text that the dashboard must show with the data. */
  readonly credit: string;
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
    readonly notes: readonly string[];
  }[];
  readonly afterAirlineId: string | null;
}

export interface Audit extends Item {
  readonly airlineId: string;
  readonly fromAirportId: string;
  readonly toAirportId: string;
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
  readonly 'airline-types': Row;
  readonly areas: AreaRow;
  readonly letters: LetterRow;
  readonly statuses: StatusRow;
  readonly tiers: TierRow;
  readonly limits: LimitRow;
  readonly levels: LevelRow;
  readonly pages: PageRow;
  readonly labels: Row;
  readonly staff: StaffRow;
}

export interface WorldKinds {
  readonly countries: CountryRow;
  readonly airports: AirportRow;
  readonly capacities: CapacityRow;
  readonly aircraft: Row;
  readonly sources: SourceRow;
}

export type Kinds = RecordKinds & TableKinds & WorldKinds;

/** The location of each file from the top folder, and its text. */
export type Files = ReadonlyMap<string, string>;

export interface Problem {
  readonly path: string;
  readonly message: string;
}

/** The file `maps/land.json`. Its schema gives the function of each field. */
export interface LandFile {
  readonly scale: number;
  readonly arcs: readonly string[];
  readonly land: readonly (readonly (readonly number[])[])[];
  readonly borders: readonly number[];
}
