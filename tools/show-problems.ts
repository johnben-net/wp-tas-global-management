import { type Label, messageFor } from '../src/model/labels.ts';
import type { Problem } from '../src/model/types.ts';

/** Shows one line for each problem, and makes the command stop with an error. */
export function showProblems(label: Label, problems: readonly Problem[]): void {
  for (const { path, message } of problems) {
    // GitHub Actions reads a line that starts with "::" as a command. Thus, a record must not make a new line.
    const text = messageFor(label, path, message);
    console.error(text.replace(/[\r\n]+/g, ' ').replace(/^::/, ' ::'));
  }
  if (problems.length > 0) process.exitCode = 1;
}
