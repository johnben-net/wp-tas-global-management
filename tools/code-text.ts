// Finds the parts of a code file: its code without comments, its texts in quotes, and the files that it reads.
import { dirname, join } from 'node:path/posix';

const LITERAL = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/;
const LITERAL_OR_COMMENT = new RegExp(`(${LITERAL.source})|/\\*[\\s\\S]*?\\*/|//[^\\n]*`, 'g');

export const matchesIn = (text: string, pattern: RegExp) => [...text.matchAll(pattern)];

/** A text in quotes can contain the start of a comment, for example in "./pages/*.tsx". It stays. */
export function withoutComments(text: string): string {
  return text.replace(LITERAL_OR_COMMENT, (_, literal: string | undefined) => literal ?? '');
}

/** The texts in quotes, without their values. `${number} airlines` becomes " airlines". */
export function literalsIn(code: string): string[] {
  return matchesIn(code, new RegExp(LITERAL, 'g')).map(([literal]) =>
    literal.slice(1, -1).replace(/\$\{[^}]*\}/g, ''),
  );
}

export interface Reading {
  /** A path from the top folder, or the name of a library. */
  readonly target: string;
  readonly isLibrary: boolean;
  readonly isOnlyTypes: boolean;
}

/** All files and libraries that a module reads: `import`, `export from`, `import()`, and `glob()`. */
export function readingsIn(path: string, text: string): Reading[] {
  const code = withoutComments(text);
  const reading = (name: string, isOnlyTypes = false): Reading => {
    const isLibrary = !name.startsWith('.');
    return { target: isLibrary ? name : join(dirname(path), name), isLibrary, isOnlyTypes };
  };
  return [
    ...matchesIn(code, /^(?:import|export)\s+(type\s)?([^'"`;]*?)\s*from\s+'([^']+)'/gm).map(
      ([, type, items = '', name = '']) => {
        const names = items
          .replace(/[{}]/g, '')
          .split(',')
          .filter((item) => item.trim());
        const isOnlyTypes = names.length > 0 && names.every((item) => /^\s*type\s/.test(item));
        return reading(name, type !== undefined || isOnlyTypes);
      },
    ),
    ...matchesIn(code, /\bimport\s*\(?\s*'([^']+)'/g).map(([, name = '']) => reading(name)),
    ...matchesIn(code, /\bglob(?:<[^(]*>)?\(([^)]*)/g).flatMap(([, parameters = '']) =>
      literalsIn(parameters)
        .filter((name) => name.startsWith('.'))
        .map((name) => reading(name)),
    ),
  ];
}
