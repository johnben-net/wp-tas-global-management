// Finds each text in the code that does not come from a table, a theme, or a type.
// If this module does not know a text, it is an error.
import type { Files } from '../src/model/types.ts';
import { rowsIn, TABLES_OF_THE_CODE } from './code-tables.ts';
import { codeIn, type Node, nameOf, type Parent, type Place, textOf } from './code-text.ts';

/** Only the owner uses these tools, on their computer. Thus, their messages are not in the label table. */
export const TOOLS_OF_THE_OWNER = /^tools\/(code|make|grading)-[\w-]+\.ts$/;
/** This layer writes styles and pictures from the values of a theme. Thus, it contains parts of their format. */
const THEME = /^src\/theme\//;
export const VIEW = /^src\/view\//;
/** Only these modules know the format of an address. */
export const WITH_ADDRESSES = /^src\/(view\/address\.ts|main\.tsx)$/;

/** The browser, Node.js, Vite, Ajv, and OpenStreetMap give these names. No person can change them. */
const NAMES_OF_OTHER_SOFTWARE = new Set(
  `string number object boolean function array undefined
  default ?url no-cache root UTC NFD Z percent exceptZero one short long numeric 2-digit
  h1 h2 h3 h4 h5 h6 td th row col button text checkbox application polite noreferrer off true false
  round evenodd repeat alphabetic style 2d utf8 utf-8 inherit asset sample aerodrome parking_position
  Enter Escape Tab Home End HEAD FETCH_HEAD`.split(/\s+/),
);
/** The parameters of these functions are names that the browser, Node.js, Git, or Vite gives. */
const FUNCTIONS_OF_OTHER_SOFTWARE =
  /^(glob|git|runGit|isSatisfactory|spawnSync|addEventListener|removeEventListener|getElementById|matchMedia|toggleAttribute|getPropertyValue|setHeader|addFormat)$/;
/** The text of these properties is only a name in the code. No page shows it. */
const PROPERTIES_WITH_A_NAME = /^(id|keyword|name|timeZone)$/;
/** The browser gives the values of these attributes. */
const ATTRIBUTES_OF_THE_BROWSER =
  /^(role|type|scope|rel|target|aria-(hidden|live|current|expanded|pressed|sort|haspopup))$/;
/** A page shows the text of these properties, or opens it. Thus, it must not be in the code. */
const PROPERTIES_WITH_A_TEXT =
  /^(aria-label|label|title|text|alt|placeholder|empty|more|all|larger|smaller|href|address|src)$/;
/** Words with a space between them, or a word that starts as a sentence. */
const SENTENCE = /\p{L}[,:]?\s+\p{L}|^\p{Lu}\p{Ll}/u;
/** The punctuation in a text for a person, for example ", " between 2 names or "%" after a number. */
const PUNCTUATION = /[,:;/|–—-]\s|\s[/|–—-]|[%°×→←·•…]/;
/** A question to the browser about the settings of the person, for example "(prefers-contrast: more)". */
const QUESTION = /^\(prefers-[\w-]+: [\w-]+\)$/;
/** The location of a file, or one part of it. */
const LOCATION = /^[\w.*@:-]*\/[\w.*/:@-]*$|^[\w-]*\.\w+$/;

export type Report = (path: string) => (place: Place) => string | undefined;

export const isWord = (text: string) => /[\p{L}\d]/u.test(text);

const isType = ({ node }: Place) =>
  node.type === 'TSLiteralType' || node.type === 'TSPropertySignature';

/** The words that a schema accepts in the data, and the name of each schema. */
function namesOfSchemas(files: Files): string[] {
  const wordsIn = (value: unknown): string[] => {
    if (typeof value !== 'object' || value === null) return [];
    const { enum: words } = value as { readonly enum?: readonly string[] };
    return [...(Array.isArray(words) ? words : []), ...Object.values(value).flatMap(wordsIn)];
  };
  return [...files].flatMap(([path, text]) => {
    const [, name] = /^schemas\/(?:.*\/)?([\w-]+)\.schema\.json$/.exec(path) ?? [];
    return name === undefined ? [] : [name, ...wordsIn(JSON.parse(text))];
  });
}

/** The words of the types, the `as const` lists, the schemas, and the identifiers in the tables of the code. */
function namesIn(code: readonly Place[], files: Files): Set<string> {
  const ofTypes = code.filter(isType).flatMap(({ node }) => {
    const name = node.type === 'TSLiteralType' ? node.literal : node.key;
    return textOf(name as Node) ?? nameOf(name);
  });
  const ofLists = code
    .filter(({ parents: [parent, list] }) => {
      const type = list?.node.typeAnnotation as Node | undefined;
      return parent?.node.type === 'ArrayExpression' && nameOf(type?.typeName) === 'const';
    })
    .flatMap(({ node }) => textOf(node) ?? []);
  const ofTables = TABLES_OF_THE_CODE.flatMap((table) =>
    rowsIn(files, `tables/${table}.json`).map(({ id }) => id),
  );
  const all = [...ofTypes, ...ofLists, ...ofTables, ...namesOfSchemas(files)];
  return new Set(all.filter((name) => /^[\w-]+$/.test(name)));
}

const isIn = (type: string, parents: readonly Parent[]) =>
  parents.some(({ node }) => node.type === type);

/** The texts that are not for a person: the name of a module, a type, or the message of an error. */
const isOfTheSoftware = ({ node, parents }: Place) =>
  (/^(Import|Export)/.test(parents[0]?.node.type ?? '') && parents[0]?.property === 'source') ||
  isIn('TSLiteralType', parents) ||
  parents.some(
    (parent) => parent.node.type === 'NewExpression' && nameOf(parent.node.callee) === 'Error',
  ) ||
  (node.type === 'Literal' && isIn('TSExternalModuleReference', parents));

/** The elements that can give a text to a page, for example the 2 results of a condition. */
const CAN_GIVE_A_TEXT = new Set([
  'ConditionalExpression.consequent',
  'ConditionalExpression.alternate',
  'LogicalExpression.left',
  'LogicalExpression.right',
  'BinaryExpression.left',
  'BinaryExpression.right',
  'TemplateLiteral.quasis',
  'TemplateLiteral.expressions',
  'ParenthesizedExpression.expression',
  'ArrayExpression.elements',
  'MemberExpression.object',
  'CallExpression.callee',
  'JSXExpressionContainer.expression',
]);

/** True if a page shows the result of this element. A constant shows if a page shows its name. */
function isShown(code: readonly Place[], { node, parents }: Place): boolean {
  const parent = parents.find(
    ({ node: { type, operator, property: name }, property }) =>
      !CAN_GIVE_A_TEXT.has(`${type}.${property}`) ||
      (type === 'BinaryExpression' && operator !== '+') ||
      (type === 'MemberExpression' && /^(includes|indexOf|some|every|length)$/.test(nameOf(name))),
  );
  if (parent === undefined) return false;
  const { type } = parent.node;
  if (/^JSX(Element|Fragment)$/.test(type)) return parent.property === 'children';
  if (type === 'JSXAttribute') return PROPERTIES_WITH_A_TEXT.test(nameOf(parent.node.name));
  if (type === 'Property')
    return parent.property === 'value' && PROPERTIES_WITH_A_TEXT.test(nameOf(parent.node.key));
  // A constant, or a parameter with a value that it has if nobody gives one
  const name = nameOf(type === 'AssignmentPattern' ? parent.node.left : parent.node.id);
  if (!/^(VariableDeclarator|AssignmentPattern)$/.test(type) || name === '') return false;
  return code.some(
    (other) =>
      other.node !== node &&
      other.node.type === 'Identifier' &&
      other.node.name === name &&
      !/^(VariableDeclarator|AssignmentPattern)$/.test(other.parents[0]?.node.type ?? '') &&
      isShown(code, other),
  );
}

/** True if the text gives the name of one row, for example `airline.id === 'lusovia'`. */
function selectsRow({ parents: [parent, next, last] }: Place): boolean {
  const isId = (value: unknown) => /(^id|Id)$/.test(nameOf(value));
  if (parent === undefined) return false;
  const { node, property } = parent;
  if (node.type === 'BinaryExpression') return isId(node.left) || isId(node.right);
  if (node.type === 'SwitchCase') return isId(next?.node.discriminant);
  if (node.type === 'Property') return property === 'value' && /Id$/.test(nameOf(node.key));
  if (node.type === 'VariableDeclarator') return true;
  // A page gives the identifier to the frame, for example `thisPage.open(id)`.
  if (node.type === 'CallExpression' && nameOf(node) === 'open') return true;
  return (
    node.type === 'ArrayExpression' &&
    nameOf(next?.node) === 'includes' &&
    [last?.node.arguments].flat().some(isId)
  );
}

/** True if the browser, Node.js, Git, or Vite gives this text, or if it is only a name in the code. */
function isOfOtherSoftware({ node, parents }: Place): boolean {
  const [parent] = parents;
  const text = textOf(node) ?? '';
  const isInFunction = parents.some(
    (other) =>
      other.node.type === 'CallExpression' && FUNCTIONS_OF_OTHER_SOFTWARE.test(nameOf(other.node)),
  );
  const isName =
    parent?.node.type === 'Property' && PROPERTIES_WITH_A_NAME.test(nameOf(parent.node.key));
  const isAttribute =
    parent?.node.type === 'JSXAttribute' &&
    ATTRIBUTES_OF_THE_BROWSER.test(nameOf(parent.node.name));
  return (
    NAMES_OF_OTHER_SOFTWARE.has(text) ||
    QUESTION.test(text) ||
    isInFunction ||
    isAttribute ||
    (isName && node.type !== 'TemplateElement')
  );
}

/** A page finds its modules with their locations. It must not open a location. */
function isLocation({ node, parents }: Place, isView: boolean): boolean {
  const text = textOf(node) ?? '';
  const isPart = node.type === 'TemplateElement';
  return (
    (LOCATION.test(text) || (isPart && /^[-/]?[\w-]+[-/]$/.test(text))) &&
    (!isView || (isPart && isIn('MemberExpression', parents)))
  );
}

/** The identifiers of all rows that the code must not contain, and the table of each one. */
function rowsOfTheOwner(files: Files): Map<string, string> {
  const tables = [...files.keys()].flatMap((path) => {
    const [, table = ''] = /^tables\/([\w-]+)\.json$/.exec(path) ?? [];
    return table === '' || TABLES_OF_THE_CODE.includes(table) ? [] : [table];
  });
  return new Map(
    tables.flatMap((table) => rowsIn(files, `tables/${table}.json`).map(({ id }) => [id, table])),
  );
}

export function textReport(code: readonly Place[], files: Files): Report {
  const names = namesIn(code, files);
  const rows = rowsOfTheOwner(files);

  return (path) => {
    const ofModule = codeIn(path, files.get(path) ?? '');
    const [isView, isTheme] = [VIEW.test(path), THEME.test(path)];
    const isOfTheOwner = TOOLS_OF_THE_OWNER.test(path);
    return (place) => {
      const text = textOf(place.node);
      if (text === undefined || text === '' || isOfTheSoftware(place)) return undefined;
      const error = `This text is not in the label table: ${text.trim()}`;

      if (isOfTheOwner) return undefined;
      if (text.startsWith('#/') && !WITH_ADDRESSES.test(path))
        return `Only the frame can write an address: ${text}`;
      if (/^#[\da-f]{3,8}$/i.test(text)) return `This color is not in a theme: ${text}`;
      if (isView && /^-?[\d.]+(px|r?em|ch|%|vw|vh|m?s)$/.test(text))
        return `This dimension is not in a theme: ${text}`;
      // A page must not add a word, a unit, or punctuation to the texts of the tables.
      if (isView && /\S/.test(text) && isShown(ofModule, place)) return error;

      const table = rows.get(text);
      if (table !== undefined && (!names.has(text) || selectsRow(place)))
        return `The code contains the identifier "${text}" of tables/${table}.json.`;
      if (isOfOtherSoftware(place)) return undefined;
      if (/\d/.test(text) && !text.includes('www.w3.org'))
        return `This number is not in a table, a theme, or the constants: ${text}`;
      if (isTheme) return /^\p{Lu}/u.test(text) ? error : undefined;
      if (PUNCTUATION.test(text) || SENTENCE.test(text)) return error;
      if (!isWord(text) || names.has(text) || text.startsWith('--')) return undefined;
      return isLocation(place, isView) ? undefined : error;
    };
  };
}
