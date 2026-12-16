// GitHub uses this to add the records of a pull request to `main`.
// The code in this folder is from `main`. The pull request gives only data.
import { spawnSync } from 'node:child_process';
import { readLabels } from '../src/model/labels.ts';
import { valueOfLimit } from '../src/model/limits.ts';
import { readRegister } from '../src/model/register.ts';
import { git, isSatisfactory } from './git.ts';
import { examine } from './pull-request.ts';
import { readFiles } from './read-files.ts';
import { showProblems } from './show-problems.ts';

const files = readFiles('.');
const label = readLabels(files);
const maximum = valueOfLimit(readRegister(files).register, 'sendCycles');
const { PULL_REQUEST = '', HEAD_COMMIT = '', ACCOUNT = '' } = process.env;

/** Does all the checks one time. Tells if a new change in `main` makes one more cycle necessary. */
function add(): boolean {
  git('fetch', '--quiet', 'origin', 'main');
  const base = git('rev-parse', 'FETCH_HEAD');
  git('checkout', '--quiet', '--detach', base);

  const { tree, problems, hasOnlyRecords } = examine(base, HEAD_COMMIT, ACCOUNT);
  showProblems(label, problems);
  if (problems.length > 0) return false;
  if (!hasOnlyRecords) {
    console.log(label('ownerMustAdd'));
    return false;
  }

  const message = label('addRecords', { number: PULL_REQUEST });
  const commit = git('commit-tree', tree, '-p', base, '-p', HEAD_COMMIT, '-m', message);
  git('checkout', '--quiet', '--detach', commit);
  const { status } = spawnSync('npm', ['run', 'check'], { stdio: 'inherit' });
  if (status !== 0) {
    process.exitCode = 1;
    return false;
  }
  // Git does not accept this if `main` has a new change. Then, do all checks again with that change.
  if (!isSatisfactory('push', '--quiet', 'origin', `${commit}:refs/heads/main`)) return true;
  console.log(label('recordsAreAdded', { commit }));
  return false;
}

git('fetch', '--quiet', 'origin', `refs/pull/${PULL_REQUEST}/head`);
let cycles = 1;
while (add()) {
  if (cycles >= maximum) throw new Error('`main` changed during each cycle.');
  cycles += 1;
}
