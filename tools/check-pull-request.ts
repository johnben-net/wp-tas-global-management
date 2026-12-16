// Examines the last commit before you send it. Parameter: your GitHub account.
import { git } from './git.ts';
import { examine } from './pull-request.ts';
import { showProblems } from './show-problems.ts';

const [account = '', head = 'HEAD', base = 'origin/main'] = process.argv.slice(2);
const { problems } = examine(git('rev-parse', base), git('rev-parse', head), account);
showProblems(problems);
console.log(`${problems.length} problems`);
