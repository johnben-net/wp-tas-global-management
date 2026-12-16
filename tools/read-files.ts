import { globSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import type { Files } from '../src/model/types.ts';

/** The folders that contain the data. */
export const DATA = ['tables', 'world', 'schemas', 'records'];

/** Reads all JSON files of the register below the top folder. */
export function readFiles(top: string): Files {
  const paths = DATA.flatMap((folder) => globSync(`${folder}/**/*.json`, { cwd: top }));
  return new Map(
    paths.sort().map((path) => [path.split(sep).join('/'), readFileSync(join(top, path), 'utf8')]),
  );
}
