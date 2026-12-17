// The terminals of an airport, their parts, and their gates.
import { countGates } from './gates.ts';
import { nameComparison } from './names.ts';
import { total } from './numbers.ts';
import { entries, find, type Register } from './register.ts';
import { appliesAt } from './time.ts';
import type { GateGroup, GatesRow, TerminalRow } from './types.ts';

/** The table of OpenStreetMap has its own license. Thus, 2 tables can give the gates of a terminal. */
export const GATE_TABLES = ['terminals', 'map-gates'] as const;

export interface TerminalItem {
  readonly id: string;
  readonly label: string;
  /** The name of the terminal that contains this part. Empty for a terminal. */
  readonly terminal: string | null;
  readonly gates: readonly GateGroup[];
  readonly numberOfGates: number | null;
  /** If true, the list tells the person that the gates are missing. A terminal can tell it for its parts. */
  readonly isWithoutData: boolean;
}

/** The terminals and their parts. */
export const terminalsOf = (
  register: Register,
  airportId: string,
  date: string,
): readonly TerminalRow[] =>
  entries(register, 'terminals')
    .map(({ value }) => value)
    .filter((row) => row.airportId === airportId && appliesAt(row, date));

/** The rows that give the data of a terminal. The first one is the terminal. */
export const gateRowsOf = (
  register: Register,
  terminalId: string,
  date: string,
): readonly GatesRow[] =>
  GATE_TABLES.flatMap((kind) => find(register, kind, terminalId) ?? []).filter((row) =>
    appliesAt(row, date),
  );

type Gates = Pick<TerminalItem, 'gates' | 'numberOfGates'>;
const hasGates = ({ gates, numberOfGates }: Gates) => gates.length > 0 || numberOfGates !== null;

/** Each terminal is immediately before its parts. */
export function listTerminals(register: Register, airportId: string, date: string): TerminalItem[] {
  const compareNames = nameComparison(register);
  const rows = terminalsOf(register, airportId, date)
    .map(({ id, label, terminalId, numberOfGates }) => ({
      id,
      label,
      terminalId,
      numberOfGates,
      gates: gateRowsOf(register, id, date).flatMap(({ gates }) => gates),
    }))
    .sort((a, b) => compareNames(a.label, b.label));
  const itemOf = (row: (typeof rows)[number], terminal: string | null, isWithoutData: boolean) => ({
    id: row.id,
    label: row.label,
    terminal,
    gates: row.gates,
    numberOfGates: row.numberOfGates,
    isWithoutData,
  });
  return rows
    .filter(({ terminalId }) => terminalId === null)
    .flatMap((terminal) => {
      const parts = rows.filter(({ terminalId }) => terminalId === terminal.id);
      const isInParts = parts.some(hasGates);
      return [
        itemOf(terminal, null, !hasGates(terminal) && !isInParts),
        // If no part has gates, the terminal gives the result for all of them.
        ...parts.map((part) => itemOf(part, terminal.label, !hasGates(part) && isInParts)),
      ];
    });
}

/**
 * The number of gates at the airport. A number from a source is better than the number of gates in the
 * tables. The result is empty if the tables have no gates of this airport.
 */
export function numberOfGatesAt(
  register: Register,
  airportId: string,
  date: string,
): number | null {
  const rows = terminalsOf(register, airportId, date);
  const gatesIn = (row: TerminalRow): number =>
    row.numberOfGates ??
    countGates(gateRowsOf(register, row.id, date).flatMap(({ gates }) => gates)) +
      total(rows.filter(({ terminalId }) => terminalId === row.id).map(gatesIn));
  return total(rows.filter(({ terminalId }) => terminalId === null).map(gatesIn)) || null;
}
