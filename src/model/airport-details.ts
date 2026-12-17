// The runways and the terminals of one airport. They are necessary only for a page that shows one airport.
import { runwaysOf } from './airport-capacity.ts';
import { type Named, nameOf } from './names.ts';
import type { OpenRegister } from './results.ts';
import { type Drawing, drawRunways } from './runway-drawing.ts';
import { listTerminals, type TerminalItem } from './terminals.ts';
import type { Runway } from './types.ts';

export interface RunwayItem extends Pick<Runway, 'start' | 'end' | 'length' | 'width'> {
  readonly id: string;
  readonly surface: Named | null;
}

export interface AirportDetails {
  readonly runways: readonly RunwayItem[];
  /** Empty if the source does not give the position of each runway. */
  readonly drawing: Drawing | null;
  readonly terminals: readonly TerminalItem[];
}

export function describeAirport({ register, results }: OpenRegister, id: string): AirportDetails {
  const runways = runwaysOf(register, id, results.date);
  return {
    runways: runways.map(({ start, end, length, width, surfaceId }) => ({
      id: start,
      start,
      end,
      length,
      width,
      surface: surfaceId === null ? null : nameOf(register, 'surfaces', surfaceId),
    })),
    drawing: drawRunways(runways),
    terminals: listTerminals(register, id, results.date),
  };
}
