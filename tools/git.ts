import { spawnSync } from 'node:child_process';
import { FOLDERS } from '../src/model/register.ts';
import type { Files } from '../src/model/types.ts';

interface Result {
  readonly status: number | null;
  readonly stdout: Buffer;
}

function runGit(parameters: readonly string[], input = ''): Result {
  // The result can contain all files of the register.
  const result = spawnSync('git', parameters, { input, maxBuffer: Number.POSITIVE_INFINITY });
  if (result.error !== undefined) throw result.error;
  if (result.status !== 0 && result.status !== 1)
    throw new Error(`git ${parameters[0]}: ${result.stderr}`);
  return result;
}

/** Does a Git command and gives its text. */
export function git(...parameters: readonly string[]): string {
  const { status, stdout } = runGit(parameters);
  if (status !== 0) throw new Error(`git ${parameters[0]} was not satisfactory.`);
  return stdout.toString('utf8').trim();
}

/** Tells if a Git command was satisfactory. */
export function isSatisfactory(...parameters: readonly string[]): boolean {
  return runGit(parameters).status === 0;
}

/** Puts 2 commits together, but changes no files. Gives no result if the 2 commits do not agree. */
export function mergeTree(base: string, head: string): string | undefined {
  const { status, stdout } = runGit(['merge-tree', '--write-tree', '--no-messages', base, head]);
  return status === 0 ? stdout.toString('utf8').trim() : undefined;
}

/** The paths that are different, with the mode of each new file. The module `constants.ts` gives the modes. */
export function changedFiles(base: string, tree: string): Map<string, string> {
  const parts = git('diff-tree', '-r', '-z', '--no-renames', base, tree).split('\0');
  const files = new Map<string, string>();
  for (let index = 0; index + 1 < parts.length; index += 2)
    files.set(parts[index + 1] ?? '', parts[index]?.split(' ')[1] ?? '');
  return files;
}

/** Reads the data files from Git. It does not use the files in the folder. */
export function readFilesAt(tree: string): Files {
  const lines = git('ls-tree', '-r', '-z', tree, '--', ...FOLDERS).split('\0');
  const found = lines
    .map((line) => /^\d+ blob (\w+)\t(.+\.json)$/s.exec(line))
    .filter((match) => match !== null)
    .map((match) => ({ blob: match[1] ?? '', path: match[2] ?? '' }));
  const { stdout } = runGit(['cat-file', '--batch'], found.map(({ blob }) => `${blob}\n`).join(''));

  // For each file, Git gives one line with the number of bytes, then the contents, then the end of the line.
  const files = new Map<string, string>();
  let position = 0;
  for (const { path } of found) {
    const endOfLine = stdout.indexOf('\n', position);
    const size = Number(stdout.toString('utf8', position, endOfLine).split(' ')[2]);
    files.set(path, stdout.toString('utf8', endOfLine + 1, endOfLine + 1 + size));
    position = endOfLine + size + 2;
  }
  return files;
}
