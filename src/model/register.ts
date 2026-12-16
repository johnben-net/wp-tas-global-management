import { makeSchemaChecker, type Schema, type SchemaChecker } from './schema.ts';
import { appliesAt, stoppedAt } from './time.ts';
import type { Files, Kinds, Problem, Row, TableKinds } from './types.ts';

export interface Entry<T> {
  readonly path: string;
  readonly value: T;
}

export interface Register {
  /** The schemas, and the items of each kind with their identifiers. */
  readonly schemas: ReadonlyMap<string, Schema>;
  readonly checker: SchemaChecker;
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

interface Candidate {
  readonly path: string;
  readonly kind: string;
  readonly schemaId: string;
  readonly id: string;
  readonly value: unknown;
}

/** `tables/form.json` has the kind "form", and `records/players/x.json` has the kind "players". */
function kindOf(path: string): { folder: string; kind: string } {
  const [folder = '', name = ''] = path.split('/');
  return { folder, kind: name.replace('.json', '') };
}

function idOf(value: unknown): string {
  const id = (value as { id?: unknown } | null)?.id;
  return typeof id === 'string' ? id : '';
}

/** Reads all files. An item with an error is not in the register, and it gives a problem. */
export function readRegister(files: Files): { register: Register; problems: Problem[] } {
  const problems: Problem[] = [];
  const schemas = new Map<string, Schema>();
  const data: { path: string; value: unknown }[] = [];

  for (const [path, text] of files) {
    try {
      const value: unknown = JSON.parse(text);
      if (path.startsWith('schemas/')) schemas.set((value as Schema).$id, value as Schema);
      else data.push({ path, value });
    } catch {
      problems.push({ path, message: 'The file is not correct JSON.' });
    }
  }

  // A table that is not there makes no other error, because each table can be empty.
  for (const schemaId of schemas.keys()) {
    const path = `${schemaId.slice(1)}.json`;
    if (/^(tables|world)\//.test(path) && !files.has(path))
      problems.push({ path, message: 'This file is missing.' });
  }

  // Find all identifiers first, because an item can refer to an item in a subsequent file.
  const known = new Map<string, Map<string, unknown>>();
  const checker = makeSchemaChecker([...schemas.values()], (kind, id, time) => {
    const item = known.get(kind)?.get(id);
    if (item === undefined) return `There is no item "${id}" in ${kind}.`;
    const row = item as Partial<Row>;
    if (time === undefined || !row.endDate || !stoppedAt(row as Row, time)) return undefined;
    return `The row "${id}" in ${kind} stopped on ${row.endDate}.`;
  });

  const candidates: Candidate[] = data.flatMap(({ path, value }) => {
    const { folder, kind } = kindOf(path);
    const schemaId = `${folder}/${kind}`;
    if (folder === 'records') return [{ path, kind, schemaId, id: idOf(value), value }];
    const messages = checker.check('table', value);
    const version = schemas.get(`/${schemaId}`)?.tableVersion;
    const table = value as { schemaVersion: number; rows: unknown[] };
    if (messages.length === 0 && table.schemaVersion !== version)
      messages.push(`The version of the table must be ${version}.`);
    problems.push(...messages.map((message) => ({ path, message })));
    if (messages.length > 0) return [];
    return table.rows.map((row) => ({ path, kind, schemaId, id: idOf(row), value: row }));
  });

  for (const { path, kind, id, value } of candidates) {
    const ids = known.get(kind) ?? new Map<string, unknown>();
    if (ids.has(id))
      problems.push({ path, message: `The identifier "${id}" is in the data 2 times.` });
    known.set(kind, ids.set(id, value));
  }

  const items = new Map<string, Map<string, Entry<unknown>>>();
  for (const { path, kind, schemaId, id, value } of candidates) {
    const messages = checker.check(schemaId, value);
    if (messages.length > 0) {
      problems.push(...messages.map((text) => ({ path, message: id ? `${id}: ${text}` : text })));
      continue;
    }
    const entriesOfKind = items.get(kind) ?? new Map();
    items.set(kind, entriesOfKind.set(id, { path, value }));
  }
  return { register: { schemas, checker, items }, problems };
}
