// GitHub uses this to add the records of a pull request to `main`.
// The code in this folder is from `main`. The pull request gives only data.
import { spawnSync } from 'node:child_process';
import { git, isSatisfactory } from './git.ts';
import { examine } from './pull-request.ts';
import { showProblems } from './show-problems.ts';

const MAXIMUM_CYCLES = 5;
const { PULL_REQUEST = '', HEAD_COMMIT = '', ACCOUNT = '' } = process.env;

/** Does all the checks one time. Tells if a new change in `main` makes one more cycle necessary. */
function add(): boolean {
  git('fetch', '--quiet', 'origin', 'main');
  const base = git('rev-parse', 'FETCH_HEAD');
  git('checkout', '--quiet', '--detach', base);

  const { tree, problems, hasOnlyRecords } = examine(base, HEAD_COMMIT, ACCOUNT);
  showProblems(problems);
  if (problems.length > 0) return false;
  if (!hasOnlyRecords) {
    console.log('This pull request does not change only records. The owner must add it.');
    return false;
  }

  const message = `Add the records of pull request #${PULL_REQUEST}`;
  const commit = git('commit-tree', tree, '-p', base, '-p', HEAD_COMMIT, '-m', message);
  git('checkout', '--quiet', '--detach', commit);
  const { status } = spawnSync('npm', ['run', 'check'], { stdio: 'inherit' });
  if (status !== 0) {
    process.exitCode = 1;
    return false;
  }
  // Git does not accept this if `main` has a new change. Then, do all checks again with that change.
  if (!isSatisfactory('push', '--quiet', 'origin', `${commit}:refs/heads/main`)) return true;
  console.log(`The records are in the register: ${commit}`);
  return false;
}

git('fetch', '--quiet', 'origin', `refs/pull/${PULL_REQUEST}/head`);
let cycles = 1;
while (add()) {
  if (cycles === MAXIMUM_CYCLES) throw new Error('`main` changed during each cycle.');
  cycles += 1;
}
