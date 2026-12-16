// Finds each value in the code: the texts, the numbers, the addresses, and the styles. Each one must come
// from a table or a theme.
import type { Files, Problem } from '../src/model/types.ts';
import { codeIn, matchesIn, type Node, nameOf } from './code-text.ts';
import {
  isWord,
  type Report,
  TOOLS_OF_THE_OWNER,
  textReport,
  VIEW,
  WITH_ADDRESSES,
} from './code-words.ts';

/** The only module with facts. An inspection must examine each change to it. */
export const CONSTANTS = /^src\/constants\.ts$/;
/** The usual mathematics uses these numbers. */
const NUMBERS_OF_THE_CODE = [0, 1, 2];

const isUseful = <T>(value: T | undefined): value is T => value !== undefined;

const numberReport: Report = (path) => (place) => {
  const { node, parents } = place;
  const error = (text: unknown) =>
    `This number is not in a table, a theme, or the constants: ${text}`;
  if (node.type === 'Literal' && typeof node.value === 'number') {
    const [parent] = parents;
    const isOnlyNumbers =
      parent?.node.type === 'BinaryExpression' &&
      [parent.node.left, parent.node.right].every(
        (part) => typeof (part as Node).value === 'number',
      );
    // The value after "??" applies if a table gives no value. Thus, only 0 can be there.
    const isReplacement = parent?.node.operator === '??' && node.value !== 0;
    const isPermitted = NUMBERS_OF_THE_CODE.includes(node.value) && !isOnlyNumbers;
    return isPermitted && !isReplacement ? undefined : error(node.raw);
  }
  if (node.bigint !== undefined && node.bigint !== null) return error(node.raw);
  if (!node.regex || TOOLS_OF_THE_OWNER.test(path)) return undefined;
  const { pattern } = node.regex as { pattern: string };
  // "[0-9]" selects a type of character. It is not a number.
  const numbers = pattern.replace(/\[[^\]]*\]/g, '').match(/\d+/g) ?? [];
  return numbers.every((number) => NUMBERS_OF_THE_CODE.includes(Number(number)))
    ? undefined
    : error(node.raw);
};

/** A page that opens an address itself does not use the page table. */
function addressReport(files: Files): Report {
  return (path) => {
    // A module can use the same name for a different item, for example for a location on the globe.
    const ofModule = codeIn(path, files.get(path) ?? '')
      .filter(({ parents: [parent] }) => /^(id|params)$/.test(parent?.property ?? ''))
      .map(({ node }) => nameOf(node));
    return ({ node }) => {
      if (!path.startsWith('src/') || WITH_ADDRESSES.test(path)) return undefined;
      if (node.type !== 'MemberExpression') return undefined;
      const [object, property] = [nameOf(node.object), nameOf(node.property)];
      const isOfBrowser = /^(window|document|globalThis|self)$/.test(object);
      const name = isOfBrowser ? property : object;
      const isUsed = /^(history|location)$/.test(name) && (isOfBrowser || !ofModule.includes(name));
      return isUsed ? `Only the frame can change the address: ${object}.${property}` : undefined;
    };
  };
}

/** A part can give only a calculated value to its style, for example `{ '--value': 0.4 }`. */
const styleReport: Report = (path) => (place) => {
  const { node, parents } = place;
  if (!VIEW.test(path)) return undefined;
  if (node.type === 'JSXAttribute') {
    const isStyle = /^(fill|stroke|color|opacity|fontSize|fontFamily)$/.test(nameOf(node.name));
    const value = (node.value as Node | null)?.expression ?? node.value;
    const { value: text } = (value ?? {}) as Node;
    const isFixed = text !== undefined && !/^(none|currentcolor)$/i.test(String(text));
    return isStyle && isFixed ? `This style is not in a theme: ${nameOf(node.name)}` : undefined;
  }
  if (node.type !== 'Property') return undefined;
  const isInStyle = parents.some(
    ({ node: other, property }) =>
      (other.type === 'JSXAttribute' && nameOf(other.name) === 'style') ||
      (other.type === 'TSAsExpression' &&
        property === 'expression' &&
        nameOf((other.typeAnnotation as Node).typeName) === 'CSSProperties'),
  );
  const name = nameOf(node.key);
  return isInStyle && !name.startsWith('--') ? `This style is not in a theme: ${name}` : undefined;
};

/** The text that a browser shows before it has the register. Only the label table can give it. */
function problemsOfPage(files: Files): Problem[] {
  const path = 'index.html';
  const page = (files.get(path) ?? '').replace(/<!--[\s\S]*?-->|\{\w+\}/g, '\n');
  const attributes = matchesIn(page, /\b(?:title|alt|placeholder|aria-label)="([^"]*)"/g);
  return [...page.replace(/<[^>]*>/g, '\n').split('\n'), ...attributes.map(([, text = '']) => text)]
    .filter(isWord)
    .map((text) => ({ path, message: `This text is not in the label table: ${text.trim()}` }));
}

export function checkValues(files: Files): Problem[] {
  const paths = [...files.keys()].filter((path) =>
    /^(src\/.*|tools\/.*|vite\.config)\.tsx?$/.test(path),
  );
  const code = paths.flatMap((path) => codeIn(path, files.get(path) ?? ''));
  const reports = [textReport(code, files), numberReport, addressReport(files), styleReport];
  const problems = paths
    .filter((path) => !CONSTANTS.test(path))
    .flatMap((path) => {
      const examine = reports.map((report) => report(path));
      const messages = codeIn(path, files.get(path) ?? '').flatMap((place) =>
        examine.map((find) => find(place)).filter(isUseful),
      );
      return [...new Set(messages)].map((message) => ({ path, message }));
    });
  return [...problems, ...problemsOfPage(files)];
}
