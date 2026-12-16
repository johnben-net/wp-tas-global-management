// Finds the connections between the modules that do not agree with section 6 of the rules.
import type { Files, Problem } from '../src/model/types.ts';
import { checkAppearance, checkStyles, checkThemeNames } from './code-styles.ts';
import { checkLists, checkModules, checkNames, checkRows, hasRow } from './code-tables.ts';
import { codeIn, matchesIn, type Node, nameOf, readingsIn, withoutComments } from './code-text.ts';
import { CONSTANTS, checkValues } from './code-values.ts';

type Check = (files: Files) => Problem[];

interface Unit {
  /** The folder of the unit, or one module. The modules in a folder can always read that folder. */
  readonly location: RegExp;
  readonly canRead: readonly RegExp[];
  /** The modules from which the unit can read only the types. */
  readonly canReadTypes?: readonly RegExp[];
}

const MODEL = /^src\/model\//;
const PARTS = /^src\/view\/parts\//;
/** Some parts together, with data from the register. More than one page can use them. */
const ASSEMBLIES = /^src\/view\/assemblies\//;
/** The styles that more than one part uses */
const STYLES = /^src\/view\/styles\//;
const LABELS = /^src\/view\/labels\.ts$/;
const TOOLS_OF_PAGES = /^src\/view\/(labels|texts|dashboard)\.ts$/;
/** Only the frame knows the addresses. Thus, a page cannot select which page opens an item. */
const ADDRESSES = /^src\/view\/(address|trail)\.ts$/;

/** The first unit with the location of a module applies. */
const UNITS: readonly Unit[] = [
  // All modules can use the facts in this module.
  { location: CONSTANTS, canRead: [] },
  { location: MODEL, canRead: [] },
  { location: /^src\/theme\//, canRead: [] },
  { location: STYLES, canRead: [] },
  { location: PARTS, canRead: [LABELS, STYLES], canReadTypes: [MODEL] },
  { location: ASSEMBLIES, canRead: [MODEL, PARTS, TOOLS_OF_PAGES] },
  // The panels of one page
  { location: /^src\/view\/pages\/\w+\//, canRead: [MODEL, PARTS, ASSEMBLIES, TOOLS_OF_PAGES] },
  // One page. The folder with the same name contains its panels.
  {
    location: /^src\/view\/pages\/\w+(?=\.tsx$)/,
    canRead: [MODEL, PARTS, ASSEMBLIES, TOOLS_OF_PAGES],
  },
  // The frame finds the pages in their folder. It does not know their names.
  {
    location: /^src\/view\/app\.tsx$/,
    canRead: [
      PARTS,
      STYLES,
      TOOLS_OF_PAGES,
      ADDRESSES,
      /^src\/view\/(pages\/\*\.tsx|app\.module\.css|base\.css)$/,
    ],
  },
  { location: ADDRESSES, canRead: [ADDRESSES] },
  { location: TOOLS_OF_PAGES, canRead: [MODEL, TOOLS_OF_PAGES, ADDRESSES], canReadTypes: [PARTS] },
  { location: /^src\/main\.tsx$/, canRead: [/^src\//, /^themes\//, /^maps\//] },
];

/** Each external library, and the only modules that can use it. */
const LIBRARIES: Readonly<Record<string, RegExp>> = {
  ajv: /^src\/model\/schema\.ts$/,
  react: /^src\/(view\/|main\.tsx$)/,
  'react-dom': /^src\/main\.tsx$/,
};

const inSource = (files: Files, type: RegExp) =>
  [...files]
    .filter(([path]) => path.startsWith('src/') && type.test(path))
    .map(([path, text]) => [path, withoutComments(path, text)] as const);
const inViews = (files: Files, type: RegExp) =>
  inSource(files, type).filter(([path]) => path.startsWith('src/view/'));

const checkLayers: Check = (files) =>
  inSource(files, /\.tsx?$/).flatMap(([path, code]) => {
    const unit = UNITS.find(({ location }) => location.test(path));
    if (unit === undefined) return [{ path, message: 'This module is not in a layer.' }];
    const folder = `${unit.location.exec(path)?.[0].replace(/\/$/, '')}/`;
    return readingsIn(path, code)
      .filter(({ target, isLibrary, isOnlyTypes }) => {
        if (isLibrary) return !LIBRARIES[target.split('/')[0] ?? '']?.test(path);
        const locations = [
          CONSTANTS,
          ...unit.canRead,
          ...(isOnlyTypes ? (unit.canReadTypes ?? []) : []),
        ];
        return !target.startsWith(folder) && !locations.some((location) => location.test(target));
      })
      .map(({ target, isLibrary }) => ({
        path,
        message: isLibrary
          ? `This module must not use the library "${target.split('/')[0]}".`
          : `This module must not read ${target}.`,
      }));
  });

const checkModel: Check = (files) =>
  inSource(files, /\.ts$/)
    .filter(([path]) => MODEL.test(path))
    .flatMap(([path, code]) =>
      matchesIn(code, /Date\.now|new Date\(\)|\bfetch\(|\b(process|document|window)\./g).map(
        ([name]) => ({ path, message: `The model must get this as a parameter: ${name}` }),
      ),
    );

/** The frame gives each page its previous page. A page or a panel must not select it. */
const checkBack: Check = (files) =>
  inViews(files, /\.tsx$/)
    .filter(([path]) => !/^src\/view\/(app|parts\/(back|key))\.tsx$/.test(path))
    .flatMap(([path, code]) =>
      codeIn(path, code).flatMap(({ node, parents }) => {
        const name = nameOf(node.name ?? node.id);
        const value = (node.value as Node | null)?.expression ?? node.init;
        const isBack = node.type === 'JSXAttribute' && /^(back|isBack)$/.test(name);
        const isOfKey =
          node.type === 'JSXAttribute' && name === 'to' && nameOf(parents[0]?.node) === 'Back';
        const isConstant = node.type === 'VariableDeclarator' && name === 'back';
        if (!isBack && !isOfKey && !isConstant) return [];
        // Only the name of the parameter is correct: `back={back}` or `back={props.back}`.
        if (!isConstant && name !== 'isBack' && nameOf(value) === 'back') return [];
        const text = code.slice(node.start, node.end);
        return [{ path, message: `Only the frame can select the previous page: ${text}` }];
      }),
    );

/** Finds modules, functions, and values that no other module uses. An exported type can be only for a result. */
const checkUse: Check = (files) => {
  const code = [...files]
    .filter(([path]) => /\.tsx?$/.test(path))
    .map(([path, text]) => {
      return { text, targets: readingsIn(path, text).map(({ target }) => target) };
    });
  return inSource(files, /\.(tsx?|css)$/)
    .filter(([path]) => !hasRow(path) && path !== 'src/main.tsx')
    .flatMap(([path, text]) => {
      const readers = code.filter(({ targets }) => targets.includes(path));
      if (readers.length === 0) return [{ path, message: 'No module uses this module.' }];
      return matchesIn(text, /^export (?:async )?(?:function|const|class) (\w+)/gm)
        .map(([, name = '']) => name)
        .filter((name) => !readers.some((reader) => new RegExp(`\\b${name}\\b`).test(reader.text)))
        .map((name) => ({ path, message: `No module uses the exported item "${name}".` }));
    });
};

const CHECKS: readonly Check[] = [
  checkLayers,
  checkModel,
  checkAppearance,
  checkValues,
  checkRows,
  checkModules,
  checkNames,
  checkLists,
  checkBack,
  checkStyles,
  checkThemeNames,
  checkUse,
];

/** `files` contains the code, the tables, and the themes. */
export function checkCode(files: Files): Problem[] {
  return CHECKS.flatMap((check) => check(files));
}
