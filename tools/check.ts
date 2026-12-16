import { readLabels } from '../src/model/labels.ts';
import { checkRegister } from '../src/model/register-checks.ts';
import { readFiles } from './read-files.ts';
import { showProblems } from './show-problems.ts';

const files = readFiles(process.argv[2] ?? '.');
const label = readLabels(files);
const problems = checkRegister(files);
showProblems(label, problems);
console.log(label('dataTotal', { files: files.size, problems: problems.length }));
