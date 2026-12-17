// Reads and writes the tables that a tool makes from the files of a source.
import { readFileSync, writeFileSync } from 'node:fs';

export interface Table<T> {
  readonly schemaVersion: number;
  readonly rows: readonly T[];
}

export const readTable = <T>(path: string): Table<T> => JSON.parse(readFileSync(path, 'utf8'));

/** After this, use `npx biome check --write world` to give the file its usual format. */
export const writeTable = <T>(path: string, table: Table<T>): void =>
  writeFileSync(path, JSON.stringify(table));
