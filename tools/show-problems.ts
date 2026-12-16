import type { Problem } from '../src/model/types.ts';

/** Shows one line for each problem, and makes the command stop with an error. */
export function showProblems(problems: readonly Problem[]): void {
  for (const { path, message } of problems) {
    // GitHub Actions reads a line that starts with "::" as a command. Thus, a record must not make a new line.
    console.error(`${path}: ${message}`.replace(/[\r\n]+/g, ' ').replace(/^::/, ' ::'));
  }
  if (problems.length > 0) process.exitCode = 1;
}
