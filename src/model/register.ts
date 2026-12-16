import { type Label, messageFor, readLabels } from './labels.ts';
import { makeSchemaChecker, type Schema, type SchemaChecker } from './schema.ts';
import { appliesAt, stoppedAt } from './time.ts';
import type { Files, Kinds, Problem, Row, TableKinds } from './types.ts';

/** The folders that contain the data. */
export const FOLDERS = ['tables', 'world', 'schemas', 'records'] as const;
type Folder = (typeof FOLDERS)[number];

export const isIn = (folder: Folder, path: string) => path.startsWith(`${folder}/`);

export interface Entry<T> {
  readonly path: string;
  readonly value: T;
}

export interface Register {
  /** The schemas, and the items of each kind with their identifiers. */
  readonly schemas: ReadonlyMap<string, Schema>;
  readonly checker: SchemaChecker;
  /** The texts of the label table. */
  readonly label: Label;
  readonly items: ReadonlyMap<string, ReadonlyMap<string, Entry<unknown>>>;
}

export function entries<K extends keyof Kinds>(register: Register, kind: K): Entry<Kinds[K]>[] {
  return [...(register.items.get(kind)?.values() ?? [])] as Entry<Kinds[K]>[];
}

export function find<K extends keyof Kinds>(
  register: Register,
  kind: K,
  id: string,
): Kinds[K] | undefined {
  return register.items.get(kind)?.get(id)?.value as Kinds[K] | undefined;
}

/** The location of a table. */
export function pathOf(kind: keyof TableKinds): string {
  return `tables/${kind}.json`;
}

/** The rows of a table that apply on a date. */
export function rowsOn<K extends keyof TableKinds>(
  register: Register,
  kind: K,
  date: string,
): Kinds[K][] {
  return entries(register, kind)
    .map(({ value }) => value)
    .filter((row) => appliesAt(row, date));
}

/** One row of a table, if it applies on a date. */
export const rowOn = <K extends keyof TableKinds>(
  register: Register,
  kind: K,
  id: string,
  date: string,
): Kinds[K] | undefined => rowsOn(register, kind, date).find((row) => row.id === id);

interface WithSequence {
  readonly sequence: number;
}

/** The sequence of the rows in a table. The first row has the smallest number. */
const bySequence = (a: WithSequence, b: WithSequence) => a.sequence - b.sequence;

type KindWithSequence = {
  [K in keyof TableKinds]: Kinds[K] extends WithSequence ? K : never;
}[keyof TableKinds];

/** The rows of a table that apply on a date, in the sequence that the table gives. */
export function rowsInSequence<K extends KindWithSequence>(
  register: Register,
  kind: K,
  date: string,
): Kinds[K][] {
  return rowsOn(register, kind, date).sort(bySequence);
}

/** All rows of a table in their sequence, also the rows that stopped. Previous records can use them. */
export function allInSequence<K extends KindWithSequence>(register: Register, kind: K): Kinds[K][] {
  return entries(register, kind)
    .map(({ value }) => value)
    .sort(bySequence);
}

interface Candidate {
  readonly path: string;
  readonly kind: string;
  readonly schemaId: string;
  readonly id: string;
  readonly value: unknown;
}

/** `tables/form.json` has the kind "form", and `records/players/x.json` has the kind "players". */
export function kindOf(path: string): { folder: string; kind: string } {
  const [folder = '', name = ''] = path.split('/');
  return { folder, kind: name.replace('.json', '') };
}

function idOf(value: unknown): string {
  const id = (value as { id?: unknown } | null)?.id;
  return typeof id === 'string' ? id : '';
}

/** Reads all files. An item with an error is not in the register, and it gives a problem. */
export function readRegister(files: Files): { register: Register; problems: Problem[] } {
  const label = readLabels(files);
  const problems: Problem[] = [];
  const schemas = new Map<string, Schema>();
  const data: { path: string; value: unknown }[] = [];

  for (const [path, text] of files) {
    try {
      const value: unknown = JSON.parse(text);
      if (isIn('schemas', path)) schemas.set((value as Schema).$id, value as Schema);
      else data.push({ path, value });
    } catch {
      problems.push({ path, message: label('fileIsNotJson') });
    }
  }

  // A table that is not there makes no other error, because each table can be empty.
  for (const schemaId of schemas.keys()) {
    const path = `${schemaId.slice(1)}.json`;
    if ((isIn('tables', path) || isIn('world', path)) && !files.has(path))
      problems.push({ path, message: label('fileIsMissing') });
  }

  // Find all identifiers first, because an item can refer to an item in a subsequent file.
  const known = new Map<string, Map<string, unknown>>();
  const checker = makeSchemaChecker([...schemas.values()], label, (kind, id, time) => {
    const item = known.get(kind)?.get(id);
    if (item === undefined) return label('itemIsMissing', { id, kind });
    const row = item as Partial<Row>;
    if (time === undefined || !row.endDate || !stoppedAt(row as Row, time)) return undefined;
    return label('rowStopped', { id, kind, date: row.endDate });
  });

  const candidates: Candidate[] = data.flatMap(({ path, value }) => {
    const { folder, kind } = kindOf(path);
    const schemaId = `${folder}/${kind}`;
    if (isIn('records', path)) return [{ path, kind, schemaId, id: idOf(value), value }];
    const messages = checker.check('table', value);
    const version = schemas.get(`/${schemaId}`)?.tableVersion;
    const table = value as { schemaVersion: number; rows: unknown[] };
    if (messages.length === 0 && table.schemaVersion !== version)
      messages.push(label('versionIsNotCorrect', { version: String(version) }));
    problems.push(...messages.map((message) => ({ path, message })));
    if (messages.length > 0) return [];
    return table.rows.map((row) => ({ path, kind, schemaId, id: idOf(row), value: row }));
  });

  for (const { path, kind, id, value } of candidates) {
    const ids = known.get(kind) ?? new Map<string, unknown>();
    if (ids.has(id)) problems.push({ path, message: label('identifierIsNotUnique', { id }) });
    known.set(kind, ids.set(id, value));
  }

  const items = new Map<string, Map<string, Entry<unknown>>>();
  for (const { path, kind, schemaId, id, value } of candidates) {
    const messages = checker.check(schemaId, value);
    if (messages.length > 0) {
      problems.push(
        ...messages.map((text) => ({ path, message: id ? messageFor(label, id, text) : text })),
      );
      continue;
    }
    const entriesOfKind = items.get(kind) ?? new Map();
    items.set(kind, entriesOfKind.set(id, { path, value }));
  }
  return { register: { schemas, checker, label, items }, problems };
}
