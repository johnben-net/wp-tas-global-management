// Reads a code file with the parser of Vite: its texts, its numbers, its patterns, and the files that it reads.
import { dirname, join } from 'node:path/posix';
import { parseSync } from 'vite';

export const matchesIn = (text: string, pattern: RegExp) => [...text.matchAll(pattern)];

/** One element of the code, for example a function or a number. The parser gives the names of the types. */
export interface Node {
  readonly type: string;
  readonly start: number;
  readonly end: number;
  readonly [property: string]: unknown;
}

/** An element, and the elements that contain it. The first one is the nearest. */
export interface Place {
  readonly node: Node;
  readonly parents: readonly Parent[];
}

export interface Parent {
  readonly node: Node;
  /** The property of the parent that contains the element. */
  readonly property: string;
}

interface Code {
  readonly places: readonly Place[];
  readonly withoutComments: string;
}

const isNode = (value: unknown): value is Node =>
  typeof value === 'object' && value !== null && typeof (value as Node).type === 'string';

function placesIn(node: Node, parents: readonly Parent[] = []): Place[] {
  const children = Object.entries(node).flatMap(([property, value]) =>
    [value]
      .flat()
      .filter(isNode)
      .flatMap((child) => placesIn(child, [{ node, property }, ...parents])),
  );
  return [{ node, parents }, ...children];
}

/** The tests examine the same files many times. Thus, the results stay. */
const results = new Map<string, Code>();

function readCode(path: string, text: string): Code {
  const key = `${path}\n${text}`;
  const known = results.get(key);
  if (known !== undefined) return known;
  const { program, comments } = parseSync(path, text);
  const withoutComments = comments.reduceRight(
    (code, { start, end }) => code.slice(0, start) + code.slice(end),
    text,
  );
  const result = { places: placesIn(program as unknown as Node), withoutComments };
  results.set(key, result);
  return result;
}

/** All elements of a code file. */
export const codeIn = (path: string, text: string) => readCode(path, text).places;

/** The text of a code file or a style file. */
export const withoutComments = (path: string, text: string) =>
  path.endsWith('.css')
    ? text.replace(/\/\*[\s\S]*?\*\//g, '')
    : readCode(path, text).withoutComments;

/** The name of an item, a property, or a function, for example `label` for `label('fleet')` and `register.label('fleet')`. */
export function nameOf(value: unknown): string {
  if (!isNode(value)) return '';
  if (value.type === 'MemberExpression') return nameOf(value.property);
  if (value.type === 'CallExpression') return nameOf(value.callee);
  const name = value.name ?? value.value;
  return typeof name === 'string' ? name : nameOf(name);
}

/** The text of an element, or the text between 2 values. Empty if the element is not a text. */
export function textOf({ type, value }: Node): string | undefined {
  if (type === 'Literal' || type === 'JSXText')
    return typeof value === 'string' ? value : undefined;
  return type === 'TemplateElement' ? (value as { cooked: string }).cooked : undefined;
}

/** The texts in a code file, for example the names of styles. */
export const textsIn = (path: string, text: string) =>
  codeIn(path, text).flatMap(({ node }) => textOf(node) ?? []);

export interface Reading {
  /** A path from the top folder, or the name of a library. */
  readonly target: string;
  readonly isLibrary: boolean;
  readonly isOnlyTypes: boolean;
  /** The name of the default item in the module that reads it, for example `css`. */
  readonly name: string;
}

/** All files and libraries that a module reads: `import`, `export from`, `import()`, and `glob()`. */
export function readingsIn(path: string, text: string): Reading[] {
  const reading = (source: string, isOnlyTypes = false, name = ''): Reading => {
    const isLibrary = !source.startsWith('.');
    const target = isLibrary ? source : join(dirname(path), source);
    return { target, isLibrary, isOnlyTypes, name };
  };
  return codeIn(path, text).flatMap(({ node }) => {
    if (node.type === 'CallExpression' && nameOf(node) === 'glob')
      return (
        [node.arguments]
          .flat(2)
          .filter(isNode)
          .flatMap((parameter) =>
            parameter.type === 'ArrayExpression' ? parameter.elements : parameter,
          )
          .filter(isNode)
          // The last parameter can be an object with the options.
          .flatMap((parameter) => textOf(parameter) ?? [])
          .map((name) => reading(name))
      );
    if (!isNode(node.source) || !/^(Import|Export)/.test(node.type)) return [];
    const items = [node.specifiers].flat().filter(isNode);
    const isOnlyTypes =
      node.importKind === 'type' ||
      node.exportKind === 'type' ||
      (items.length > 0 &&
        items.every((item) => item.importKind === 'type' || item.exportKind === 'type'));
    const main = items.find(({ type }) => type === 'ImportDefaultSpecifier');
    return [reading(textOf(node.source) ?? '', isOnlyTypes, nameOf(main?.local))];
  });
}
