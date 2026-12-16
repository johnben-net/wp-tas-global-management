// Examines the last commit before you send it. Parameter: your GitHub account.
import { readLabels } from '../src/model/labels.ts';
import { git } from './git.ts';
import { examine } from './pull-request.ts';
import { readFiles } from './read-files.ts';
import { showProblems } from './show-problems.ts';

const [account = '', head = 'HEAD', base = 'origin/main'] = process.argv.slice(2);
const { problems } = examine(git('rev-parse', base), git('rev-parse', head), account);
showProblems(readLabels(readFiles('.')), problems);
