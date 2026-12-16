import { globSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { FOLDERS } from '../src/model/register.ts';
import type { Files } from '../src/model/types.ts';

/** Reads all JSON files of the register below the top folder. */
export function readFiles(top: string): Files {
  const paths = FOLDERS.flatMap((folder) => globSync(`${folder}/**/*.json`, { cwd: top }));
  return new Map(
    paths.sort().map((path) => [path.split(sep).join('/'), readFileSync(join(top, path), 'utf8')]),
  );
}
