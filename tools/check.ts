import { checkRegister } from '../src/model/register-checks.ts';
import { readFiles } from './read-files.ts';
import { showProblems } from './show-problems.ts';

const files = readFiles(process.argv[2] ?? '.');
const problems = checkRegister(files);
showProblems(problems);
console.log(`${files.size} files, ${problems.length} problems`);
