import { MODE_OF_FILE, MODE_OF_REMOVED_FILE } from '../src/constants.ts';
import { checkPullRequest } from '../src/model/change-checks.ts';
import { readLabels } from '../src/model/labels.ts';
import { isIn } from '../src/model/register.ts';
import { checkRegister } from '../src/model/register-checks.ts';
import { minuteOf } from '../src/model/time.ts';
import type { Problem } from '../src/model/types.ts';
import { changedFiles, mergeTree, readFilesAt } from './git.ts';

export interface Examination {
  /** The files after the pull request, as a Git tree. */
  readonly tree: string;
  readonly problems: readonly Problem[];
  /** Tells if the pull request changes only records. */
  readonly hasOnlyRecords: boolean;
}

/** Examines a pull request as data. It does not use the code of the pull request. */
export function examine(base: string, head: string, gitHubAccount: string): Examination {
  const before = readFilesAt(base);
  const label = readLabels(before);
  const tree = mergeTree(base, head);
  if (tree === undefined) {
    const problems = [{ path: 'records', message: label('pullRequestIsNotNew') }];
    return { tree: '', problems, hasOnlyRecords: false };
  }
  const changed = changedFiles(base, tree);
  const after = readFilesAt(tree);
  const now = minuteOf(new Date().toISOString());
  const changedPaths = [...changed.keys()];
  const problems = [
    ...[...changed]
      .filter(([, mode]) => mode !== MODE_OF_FILE && mode !== MODE_OF_REMOVED_FILE)
      .map(([path]) => ({ path, message: label('fileIsLink') })),
    ...checkPullRequest({ before, after, changedPaths, gitHubAccount, now }),
    ...checkRegister(after),
  ];
  const hasOnlyRecords =
    changedPaths.length > 0 && changedPaths.every((path) => isIn('records', path));
  return { tree, problems, hasOnlyRecords };
}
