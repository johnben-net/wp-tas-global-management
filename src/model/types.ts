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
  /** The largest congestion of this level. It is empty for the highest level. */
  readonly maximum: number | null;
  readonly function: CongestionName;
}

/** The cause of an item in the staff list. The code finds it, and the table gives its texts. */
export interface CauseRow extends Row {
  /** The label of the decision */
  readonly decisionId: string;
}

/** The items that the world map can show. The code draws them, and the table gives their texts. */
export type LayerId = 'borders' | 'airportCodes' | 'routes';

export interface LayerRow extends Row {
  readonly id: LayerId;
  readonly sequence: number;
  readonly isShownFirst: boolean;
}

/** The name of a value in a theme */
export type PanelWidth = 'third' | 'half' | 'twoThirds';

/** The identifier is also the name of the module of the panel. */
export interface PanelRow extends Row {
  /** The uses of the answers that the panel shows */
  readonly uses: readonly string[];
  readonly sequence: number;
  readonly width: PanelWidth;
}

/** The name of a value in a theme */
export type ColumnWidth =
  'symbol' | 'code' | 'percent' | 'number' | 'date' | 'text' | 'name' | 'rest';

/** One column of a list. The schema gives the function of each property. */
export interface ColumnRow {
  readonly id: string;
  readonly labelId: string;
  readonly width: ColumnWidth;
  readonly position: 'start' | 'main' | 'end' | 'part' | 'line' | 'hidden';
  readonly labelOn: 'all' | 'wide' | 'none';
  readonly isLessImportant: boolean;
}

/** The lists of the dashboard. The code finds their items, and the table gives their columns. */
export type ListId =
  | 'airlines'
  | 'otherAirlines'
  | 'airports'
  | 'countries'
  | 'players'
  | 'decisions'
  | 'corrections'
  | 'dataReport'
  | 'areas'
  | 'hubs'
  | 'fleet'
  | 'evaluations'
  | 'mapAirlines'
  | 'hubsOnMap'
  | 'airlinesAtAirport'
  | 'runways'
  | 'terminals';

export interface ListRow extends Row {
  readonly id: ListId;
  readonly shortLines: 'always' | 'tablet' | 'telephone';
  readonly isCompact: boolean;
  readonly hasSteps: boolean;
  readonly function: FunctionName | null;
  readonly emptyId: string | null;
  readonly notFoundId: string | null;
  readonly columns: readonly ColumnRow[];
}

/** The groups of values that have no list. */
export type FactsId = 'rating' | 'totals' | 'profile' | 'airlineOnMap' | 'airportOnMap';

export interface FactsRow extends Row {
  readonly id: FactsId;
  readonly values: readonly { readonly id: string; readonly labelId: string }[];
}

/** The items that a link can open. The names are the ones of their folders and tables. */
export type LinkedKind = 'airlines' | 'airports' | 'countries' | 'players';

export interface PageRow extends Row {
  readonly sequence: number;
  /** The page with the list of these items. It is empty if the page has a key at the bottom of the screen. */
  readonly parentId: string | null;
  readonly isKeyOnTelephone: boolean;
  /** The items that open on this page. */
  readonly opens: readonly LinkedKind[];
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
  readonly isLarge: boolean;
  readonly sourceId: string;
  readonly movementsSourceId: string | null;
}

/** The name of a surface, and its names in the source of the runways. */
export interface SurfaceRow extends Row {
  readonly sourceNames: readonly string[];
}

/** One runway. The schema gives the units. */
export interface Runway {
  /** The names at the 2 ends */
  readonly start: string;
  readonly end: string;
  readonly length: number | null;
  readonly width: number | null;
  readonly surfaceId: string | null;
  readonly direction: number;
  /** The position of the middle of the runway */
  readonly latitude: number | null;
  readonly longitude: number | null;
}

/** The addresses that the code uses. The table gives them. */
export type LinkId = 'credits';

/** An address that is not in the dashboard. */
export interface LinkRow extends Row {
  readonly id: LinkId;
  readonly url: string;
}

/** The open runways of one airport. The identifier is the one of the airport. */
export interface RunwayRow extends Row {
  readonly runways: readonly Runway[];
  readonly sourceId: string;
}

/** The identifier is the one of the airport. Thus, an airport has only one published capacity. */
export interface CapacityRow extends Row {
  /** The largest number of movements in the period. */
  readonly movements: number;
  readonly period: 'hour' | 'day' | 'year';
  readonly sourceId: string;
}

/** The number of stands of one airport, with the same type of identifier. */
export interface StandRow extends Row {
  readonly stands: number;
  readonly sourceId: string;
}

/** Some gates with subsequent numbers. If there is only one gate, the 2 names are the same. */
export interface GateGroup {
  readonly first: string;
  readonly last: string;
}

/** The gates of a terminal in the table of OpenStreetMap. The identifier is the one of the terminal. */
export interface GatesRow extends Row {
  readonly gates: readonly GateGroup[];
  readonly sourceId: string;
}

/** A terminal of an airport, or a part of a terminal. A record can refer to its identifier. */
export interface TerminalRow extends GatesRow {
  readonly airportId: string;
  /** The terminal that contains this part. Empty for a terminal. */
  readonly terminalId: string | null;
  /** The number in the source. One gate can have 2 numbers. Thus, the groups do not give this number. */
  readonly numberOfGates: number | null;
}

/** The passengers of one airport in one year, if no source gives its real movements. */
export interface PassengerRow extends Row {
  readonly passengers: number;
  readonly sourceId: string;
}

export interface AircraftRow extends Row {
  readonly service: 'passenger' | 'cargo';
  readonly sizeId: string;
  readonly sourceId: string;
}

export interface SourceRow extends Row {
  readonly url: string;
  /** The text that the dashboard must show with the data. */
  readonly credit: string;
  /** The credit that the dashboard must show near the data. Empty if the link to all credits is sufficient. */
  readonly shortCredit: string | null;
}

export interface StaffRow extends Row {
  readonly discordUserId: string;
  readonly gitHubAccount: string;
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
  /** The name can change, but this number does not. Thus, it identifies the person. */
  readonly discordUserId: string;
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
  readonly 'aircraft-sizes': Row;
  readonly areas: AreaRow;
  readonly letters: LetterRow;
  readonly statuses: StatusRow;
  readonly tiers: TierRow;
  readonly limits: LimitRow;
  readonly levels: LevelRow;
  readonly pages: PageRow;
  readonly labels: Row;
  readonly causes: CauseRow;
  readonly links: LinkRow;
  readonly layers: LayerRow;
  readonly panels: PanelRow;
  readonly lists: ListRow;
  readonly facts: FactsRow;
  readonly staff: StaffRow;
}

export interface WorldKinds {
  readonly countries: CountryRow;
  readonly airports: AirportRow;
  readonly surfaces: SurfaceRow;
  readonly runways: RunwayRow;
  readonly terminals: TerminalRow;
  readonly 'map-gates': GatesRow;
  readonly capacities: CapacityRow;
  readonly 'map-stands': StandRow;
  readonly stands: StandRow;
  readonly passengers: PassengerRow;
  readonly aircraft: AircraftRow;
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
