// Makes a register for the tests of the calculated values. Each test gives only the data that it examines.
import type { Files } from '../src/model/types.ts';
import { type Data, edit, evaluation, sampleFiles, submission } from './sample.ts';

export type Changes = readonly (readonly [id: string, date: string])[];

export interface PlayerData {
  readonly statuses?: Changes;
  readonly tiers?: Changes;
  readonly timeAway?: readonly { startDate: string; endDate: string | null }[];
}

export interface AirlineData {
  readonly player: string;
  readonly statuses?: Changes;
}

/** The letter and the notes of each area, for example `{ scale: ['A'], fleet: ['B', 'Too many types'] }`. */
export type Areas = Readonly<Record<string, readonly [letter: string, ...notes: string[]]>>;

export interface RatingData {
  readonly sentOn: string;
  readonly acceptedOn?: string;
  /** The letter of all the areas, if `areas` is missing. Thus, it is also the letter of the airline. */
  readonly letter?: string;
  readonly after?: string;
  readonly answers?: Data;
  /** If true, the submission has only these answers. If not, it also has the usual sample answers. */
  readonly isComplete?: boolean;
  readonly areas?: Areas;
}

export const FIRST = '2027-01-10';

const changes = (field: string, list: Changes) =>
  list.map(([id, date]) => ({
    [field]: id,
    at: `${date}T10:00Z`,
    staffId: 'pat',
    cause: 'Sample cause',
  }));

/** The tables, the schemas, and the sample world data, without records. */
function emptyWorld(): Files {
  const files = new Map([...sampleFiles()].filter(([path]) => !path.startsWith('records/')));
  // The other records do not have the player of this staff member.
  return edit(files, 'tables/staff.json', (staff) => {
    for (const row of staff.rows) row.playerId = null;
  });
}

export class World {
  private files = new Map(emptyWorld());

  with(files: Files): this {
    this.files = new Map([...this.files, ...files]);
    return this;
  }

  player(id: string, data: PlayerData = {}): this {
    const { statuses = [['active', FIRST]], tiers = [['noClipper', FIRST]], timeAway = [] } = data;
    return this.set(`players/${id}`, {
      schemaVersion: 1,
      id,
      discordName: id,
      startDate: statuses[0]?.[1] ?? FIRST,
      statusChanges: changes('statusId', statuses),
      tierChanges: changes('tierId', tiers),
      timeAway,
    });
  }

  airline(id: string, { player, statuses = [['active', FIRST]] }: AirlineData): this {
    return this.set(`airlines/${id}`, {
      schemaVersion: 1,
      id,
      playerId: player,
      startDate: statuses[0]?.[1] ?? FIRST,
      statusChanges: changes('statusId', statuses),
    });
  }

  submission(airlineId: string, { sentOn, answers = {}, isComplete }: RatingData): this {
    const record = submission(airlineId, `${sentOn}T08:00Z`);
    const time = `${sentOn.replaceAll('-', '')}t0800`;
    return this.set(`submissions/${airlineId}/${time}`, {
      ...record,
      answers: isComplete ? answers : { ...record.answers, ...answers },
    });
  }

  /** Adds a submission and its evaluation. */
  rating(airlineId: string, data: RatingData): this {
    const { sentOn, acceptedOn = sentOn, letter = 'letterA', after = null } = data;
    const previous = [...this.files.keys()].some((path) =>
      path.startsWith(`records/evaluations/${airlineId}/`),
    );
    const areas = ['scale', 'network', 'fleet', 'world', ...(previous ? ['growth'] : [])];
    const submissionId = `${airlineId}-${sentOn.replaceAll('-', '')}t0800`;
    const record = evaluation(airlineId, submissionId, `${acceptedOn}T12:00Z`, areas);
    this.submission(airlineId, data);
    return this.set(`evaluations/${airlineId}/${acceptedOn.replaceAll('-', '')}t1200`, {
      ...record,
      areas: data.areas
        ? Object.entries(data.areas).map(([areaId, [areaLetter, ...notes]]) => ({
            areaId,
            letterId: `letter${areaLetter}`,
            notes,
          }))
        : record.areas.map((area) => ({ ...area, letterId: letter })),
      afterAirlineId: after,
    });
  }

  audit(id: string, airlineId: string, date: string): this {
    return this.set(`audits/${id}`, {
      schemaVersion: 1,
      id,
      airlineId,
      fromAirportId: 'UBN',
      toAirportId: 'PEK',
      service: 'passenger',
      question: 'Sample question',
      startedAt: `${date}T10:00Z`,
      staffId: 'pat',
      result: null,
    });
  }

  all(): Files {
    return this.files;
  }

  private set(name: string, record: object): this {
    this.files.set(`records/${name}.json`, JSON.stringify(record));
    return this;
  }
}
