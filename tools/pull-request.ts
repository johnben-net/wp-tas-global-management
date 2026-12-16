import { checkPullRequest } from '../src/model/change-checks.ts';
import { checkRegister } from '../src/model/register-checks.ts';
import type { Problem } from '../src/model/types.ts';
import { changedFiles, mergeTree, readFilesAt } from './git.ts';

export interface Examination {
  /** The files after the pull request, as a Git tree. */
  readonly tree: string;
  readonly problems: readonly Problem[];
  /** Tells if the pull request changes only records. */
  readonly hasOnlyRecords: boolean;
}

const USUAL_FILE = '100644';
const REMOVED = '000000';

/** Examines a pull request as data. It does not use the code of the pull request. */
export function examine(base: string, head: string, gitHubAccount: string): Examination {
  const tree = mergeTree(base, head);
  if (tree === undefined) {
    const message = 'The pull request does not agree with a new change in `main`. Make it again.';
    return { tree: '', problems: [{ path: 'records', message }], hasOnlyRecords: false };
  }
  const changed = changedFiles(base, tree);
  const after = readFilesAt(tree);
  const now = `${new Date().toISOString().slice(0, 16)}Z`;
  const changedPaths = [...changed.keys()];
  const problems = [
    ...[...changed]
      .filter(([, mode]) => mode !== USUAL_FILE && mode !== REMOVED)
      .map(([path]) => ({ path, message: 'This must be a file, not a link.' })),
    ...checkPullRequest({ before: readFilesAt(base), after, changedPaths, gitHubAccount, now }),
    ...checkRegister(after),
  ];
  const hasOnlyRecords =
    changedPaths.length > 0 && changedPaths.every((path) => path.startsWith('records/'));
  return { tree, problems, hasOnlyRecords };
}
