// Compares the code with the rows of the tables: the identifiers, the modules, and the values of each list.
import { namesInText } from '../src/model/labels.ts';
import type { Files, Problem, Row } from '../src/model/types.ts';
import { codeIn, matchesIn, type Node, nameOf, type Place, textOf } from './code-text.ts';

/** The tables with identifiers that the code can contain, because the code must know the function of each row. */
export const TABLES_OF_THE_CODE = [
  'labels',
  'limits',
  'links',
  'causes',
  'layers',
  'lists',
  'facts',
];

type RowOfTable = Row & Readonly<Record<string, unknown>>;

export const rowsIn = (files: Files, path: string): readonly RowOfTable[] =>
  JSON.parse(files.get(path) ?? '{"rows":[]}').rows;
const idsIn = (files: Files, path: string) => rowsIn(files, path).map(({ id }) => id);

/** The functions that get the identifier of a row, and the table with that row. */
const FUNCTIONS_WITH_ID = new Map([
  ['label', 'labels'],
  ['messageOf', 'labels'],
  ['readLabels', 'labels'],
  ['limit', 'limits'],
  ['limitOf', 'limits'],
  ['numberOfLimit', 'limits'],
  ['valueOfLimit', 'limits'],
  ['numberOf', 'labels'],
]);

/** The types that contain the identifiers of rows, and the table with these rows. */
const TYPES_WITH_IDS = new Map([
  ['StaffCause', 'causes'],
  ['LayerId', 'layers'],
  ['LinkId', 'links'],
  ['ListId', 'lists'],
  ['FactsId', 'facts'],
]);

/** The texts that an element can give. For example, a condition can give 2 texts. */
function textsOf(value: unknown): string[] {
  const node = value as Node;
  if (node.type === 'ConditionalExpression')
    return [node.consequent, node.alternate].flatMap(textsOf);
  return [textOf(node) ?? []].flat();
}

/** The code and the tables contain these identifiers of rows. Thus, the rows are necessary. */
export function checkRows(files: Files): Problem[] {
  const code = [...files].filter(([path]) => /^(src|tools)\/.*\.tsx?$/.test(path));
  const page = 'index.html';
  const ofPage = namesInText(files.get(page) ?? '');
  const used = [
    ...code.flatMap(([path, text]) =>
      codeIn(path, text).flatMap(({ node }) => {
        const tableOfType =
          node.type === 'TSTypeAliasDeclaration' && TYPES_WITH_IDS.get(nameOf(node.id));
        if (tableOfType)
          // A type with only one identifier has no list of types.
          return [(node.typeAnnotation as Node).types ?? node.typeAnnotation]
            .flat()
            .map(
              (type) => [tableOfType, path, textOf((type as Node).literal as Node) ?? ''] as const,
            );
        const table = node.type === 'CallExpression' && FUNCTIONS_WITH_ID.get(nameOf(node));
        if (!table) return [];
        // The identifier is before the values of the label.
        return [node.arguments]
          .flat()
          .flatMap(textsOf)
          .map((id) => [table, path, id] as const);
      }),
    ),
    ...ofPage.map((id) => ['labels', page, id] as const),
  ];
  const missing = used
    .filter(([table, , id]) => !idsIn(files, `tables/${table}.json`).includes(id))
    .map(([table, path, id]) => ({
      path,
      message: `There is no row "${id}" in tables/${table}.json.`,
    }));
  // A row can also select a label, for example the decision of a cause.
  const ofTables = [...files].flatMap(([path, text]) =>
    path.startsWith('tables/') ? matchesIn(text, /"\w+Id":\s*"(\w+)"/g).map(([, id]) => id) : [],
  );
  // The type gives the name of a row, but it does not use the row.
  const isInType = ({ parents }: Place) =>
    parents.some(
      ({ node }) => node.type === 'TSTypeAliasDeclaration' && TYPES_WITH_IDS.has(nameOf(node.id)),
    );
  const texts = new Set(
    code.flatMap(([path, text]) =>
      codeIn(path, text)
        .filter((place) => !isInType(place))
        .flatMap(({ node }) => textOf(node) ?? []),
    ),
  );
  const inUse = new Set([...ofTables, ...ofPage, ...texts]);
  const notInUse = TABLES_OF_THE_CODE.flatMap((table) => {
    const path = `tables/${table}.json`;
    return idsIn(files, path)
      .filter((id) => !inUse.has(id))
      .map((id) => ({ path, message: `The row "${id}" is not in use.` }));
  });
  return [...missing, ...notInUse];
}

interface ModuleTable {
  readonly table: string;
  /** Each module in this folder has a row with the same name. */
  readonly folder: string;
  /** Each module exports this function. */
  readonly item: string;
}

/** The tables that select modules. The code finds these modules in their folder. */
const MODULE_TABLES: readonly ModuleTable[] = [
  { table: 'pages', folder: 'src/view/pages/', item: 'Page' },
  { table: 'panels', folder: 'src/view/pages/airline/', item: 'Content' },
];

const isModuleOf = ({ folder }: ModuleTable, path: string) =>
  path.startsWith(folder) && /^\w+\.tsx$/.test(path.slice(folder.length));

/** True if a table selects this module. Then, no other module reads it directly. */
export const hasRow = (path: string) => MODULE_TABLES.some((table) => isModuleOf(table, path));

export function checkModules(files: Files): Problem[] {
  return MODULE_TABLES.flatMap((unit) => {
    const { table, folder, item } = unit;
    const path = `tables/${table}.json`;
    const ids = idsIn(files, path);
    const modules = [...files].filter(([module]) => isModuleOf(unit, module));
    const exported = new RegExp(`^export function ${item}\\(`, 'm');
    return [
      ...ids
        .filter((id) => !files.has(`${folder}${id}.tsx`))
        .map((id) => ({ path, message: `The row "${id}" has no module.` })),
      ...modules
        .filter(([module]) => !ids.some((id) => module === `${folder}${id}.tsx`))
        .map(([module]) => ({ path: module, message: `This module has no row in ${path}.` })),
      ...modules
        .filter(([, code]) => !exported.test(code))
        .map(([module]) => ({
          path: module,
          message: `This module must export the function "${item}".`,
        })),
    ];
  });
}

/** The page table can select a page to open one item. Then, the page must know its items. */
export function checkNames(files: Files): Problem[] {
  const path = 'tables/pages.json';
  return rowsIn(files, path)
    .filter(({ id, opens }) => {
      const code = files.get(`src/view/pages/${id}.tsx`);
      return [opens ?? []].flat().length > 0 && code && !/^export const nameOfItem\b/m.test(code);
    })
    .map(({ id }) => ({
      path,
      message: `The page "${id}" cannot open one item, because it does not export "nameOfItem".`,
    }));
}

interface ValuesInCode {
  readonly path: string;
  readonly ids: readonly string[];
  /** The names of the values that the code can show */
  readonly names: readonly string[];
}

/** The names in an object, or in the constant that contains it. */
function namesIn(path: string, text: string, value: unknown): string[] {
  const node = value as Node | undefined;
  if (node?.type === 'Identifier') {
    const constant = codeIn(path, text).find(
      ({ node: other }) => other.type === 'VariableDeclarator' && nameOf(other.id) === node.name,
    );
    return constant ? namesIn(path, text, constant.node.init) : [];
  }
  if (node?.type !== 'ObjectExpression') return [];
  return [node.properties].flat().map((property) => nameOf((property as Node).key));
}

/** The values that each `<List id values>` and each `useFacts(id, item, values)` can show. */
function valuesInCode(files: Files, table: string): ValuesInCode[] {
  return [...files].flatMap(([path, text]) => {
    if (!path.startsWith('src/view/') || !path.endsWith('.tsx')) return [];
    return codeIn(path, text).flatMap(({ node }) => {
      if (table === 'lists' && node.type === 'JSXOpeningElement' && nameOf(node.name) === 'List') {
        const partOf = (name: string) => {
          const attribute = [node.attributes]
            .flat()
            .find((item) => nameOf((item as Node).name) === name);
          const value = (attribute as Node | undefined)?.value as Node | undefined;
          return value?.expression ?? value;
        };
        return { path, ids: textsOf(partOf('id')), names: namesIn(path, text, partOf('values')) };
      }
      if (table === 'facts' && node.type === 'CallExpression' && nameOf(node) === 'useFacts') {
        const [id, , values] = [node.arguments].flat();
        return { path, ids: textsOf(id), names: namesIn(path, text, values) };
      }
      return [];
    });
  });
}

/** Each list must be in use, and the code must know each value that the table selects. */
export function checkLists(files: Files): Problem[] {
  return [
    ['lists', 'columns'],
    ['facts', 'values'],
  ].flatMap(([table = '', property = '']) => {
    const path = `tables/${table}.json`;
    const inCode = valuesInCode(files, table);
    return rowsIn(files, path).flatMap((row) => {
      const uses = inCode.filter(({ ids }) => ids.includes(row.id));
      if (uses.length === 0) return [{ path, message: `No page shows the row "${row.id}".` }];
      const names = (row[property] as readonly { readonly id: string }[]).map(({ id }) => id);
      return uses.flatMap((use) =>
        names
          .filter((name) => !use.names.includes(name))
          .map((name) => ({
            path,
            message: `${use.path} has no value "${name}" for the row "${row.id}".`,
          })),
      );
    });
  });
}
