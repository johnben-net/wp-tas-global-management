// Finds the connections and the values that do not agree with section 6 of the rules.
import type { Files, Problem, Row } from '../src/model/types.ts';
import { namesOf, type Theme } from '../src/theme/theme.ts';
import { literalsIn, matchesIn, readingsIn, withoutComments } from './code-text.ts';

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
const LABELS = /^src\/view\/labels\.ts$/;
const TOOLS_OF_PAGES = /^src\/view\/(labels|texts|address|dashboard)\.ts$/;

/** The first unit with the location of a module applies. */
const UNITS: readonly Unit[] = [
  { location: MODEL, canRead: [] },
  { location: /^src\/theme\//, canRead: [] },
  { location: PARTS, canRead: [LABELS], canReadTypes: [MODEL] },
  // The panels of one page
  { location: /^src\/view\/pages\/\w+\//, canRead: [MODEL, PARTS, TOOLS_OF_PAGES] },
  // One page. The folder with the same name contains its panels.
  { location: /^src\/view\/pages\/\w+(?=\.tsx$)/, canRead: [MODEL, PARTS, TOOLS_OF_PAGES] },
  // The frame finds the pages in their folder. It does not know their names.
  {
    location: /^src\/view\/app\.tsx$/,
    canRead: [PARTS, TOOLS_OF_PAGES, /^src\/view\/(pages\/\*\.tsx|app\.module\.css|base\.css)$/],
  },
  { location: TOOLS_OF_PAGES, canRead: [MODEL, TOOLS_OF_PAGES] },
  { location: /^src\/main\.tsx$/, canRead: [/^src\//, /^themes\//, /^maps\//] },
];

/** Each external library, and the only modules that can use it. */
const LIBRARIES: Readonly<Record<string, RegExp>> = {
  ajv: /^src\/model\/schema\.ts$/,
  react: /^src\/(view\/|main\.tsx$)/,
  'react-dom': /^src\/main\.tsx$/,
};

/** The tables with identifiers that the code can contain. */
const TABLES_OF_THE_CODE = /^tables\/(limits|labels|pages)\.json$/;

const inSource = (files: Files, type: RegExp) =>
  [...files]
    .filter(([path]) => path.startsWith('src/') && type.test(path))
    .map(([path, text]) => [path, withoutComments(text)] as const);
const inViews = (files: Files, type: RegExp) =>
  inSource(files, type).filter(([path]) => path.startsWith('src/view/'));
const rowsIn = (files: Files, path: string): readonly (Row & Record<string, unknown>)[] =>
  JSON.parse(files.get(path) ?? '{"rows":[]}').rows;
const idsIn = (files: Files, path: string) => rowsIn(files, path).map(({ id }) => id);

const checkLayers: Check = (files) =>
  inSource(files, /\.tsx?$/).flatMap(([path, code]) => {
    const unit = UNITS.find(({ location }) => location.test(path));
    if (unit === undefined) return [{ path, message: 'This module is not in a layer.' }];
    const folder = `${unit.location.exec(path)?.[0].replace(/\/$/, '')}/`;
    return readingsIn(path, code)
      .filter(({ target, isLibrary, isOnlyTypes }) => {
        if (isLibrary) return !LIBRARIES[target.split('/')[0] ?? '']?.test(path);
        const locations = [...unit.canRead, ...(isOnlyTypes ? (unit.canReadTypes ?? []) : [])];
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

/** Only these words can be in a style with a color. All colors come from the theme. */
const WORDS_OF_COLORS = new Set(
  `none inherit currentcolor transparent solid dotted dashed underline calc to right
  linear-gradient repeating-linear-gradient conic-gradient no-repeat center contain`.split(/\s+/),
);
const WITH_COLOR =
  /^(--|color|background|border|outline|fill|stroke|caret|accent|text-decoration|box-sh)/;
const WITH_FONT = /^(font|text-transform|letter-spacing|line-height)/;
/** These properties contain a number that is not a dimension. */
const WITH_NUMBER = /^(order|z-index|flex|flex-grow|flex-shrink|grid-.*|aspect-ratio)$/;
/** These dimensions are a part of the structure, not of the appearance. */
const STRUCTURE = /^(0|1|-1|-?(1|50|100)%|(50|100)d?v[hw]|\d+fr)$/;
const NUMBER = /(?<![\w-])-?\d*\.?\d+[a-z%]*/gi;

/** Gives the cause if the value of a style must come from the theme. */
function problemOfStyle(property: string, value: string): string | undefined {
  const others = value.replace(/var\(--[\w-]+\)/g, ' ');
  if (property === 'content')
    return /[^\s/"]/.test(others.replace('none', '')) ? 'text' : undefined;
  if (WITH_FONT.test(property))
    return /^\s*(none|inherit|100%)?\s*$/.test(others) ? undefined : 'font';
  if (WITH_COLOR.test(property)) {
    const words = matchesIn(others, /#?[a-z][\w-]*/gi).map(([word]) => word.toLowerCase());
    const unknown = words.filter((word) => !WORDS_OF_COLORS.has(word));
    if (unknown.some((word) => !/^\d|^(px|r?em|ch|ms|s)$/.test(word))) return 'color';
  }
  if (WITH_NUMBER.test(property)) return undefined;
  const numbers = matchesIn(others, NUMBER).map(([number]) => number);
  return numbers.every((number) => STRUCTURE.test(number)) ? undefined : 'dimension';
}

/** A style and a view contain only names. Thus, a different theme can change all the values. */
const checkAppearance: Check = (files) => {
  const problem = (path: string, name: string, text: string) => ({
    path,
    message: `This ${name} is not in a theme: ${text.trim()}`,
  });
  return [
    ...inViews(files, /\.css$/).flatMap(([path, code]) =>
      matchesIn(code, /([\w-]+)\s*:\s*([^;{}]+);/g).flatMap(([text, property = '', value = '']) => {
        const cause = problemOfStyle(property, value);
        return cause ? [problem(path, cause, text.replace(/\s+/g, ' '))] : [];
      }),
    ),
    ...inViews(files, /\.tsx?$/).flatMap(([path, code]) => [
      ...literalsIn(code).flatMap((text) => {
        if (/^#[0-9a-f]{3,8}$/i.test(text)) return [problem(path, 'color', text)];
        return /^-?\d*\.?\d+(px|r?em|ch|%|vw|vh|m?s)$/.test(text)
          ? [problem(path, 'dimension', text)]
          : [];
      }),
      ...matchesIn(code, /\b(fill|stroke|color|opacity|fontSize|fontFamily)=\{?["'\d][^\s>]*/g)
        .filter(([text]) => !/=\{?["'](none|currentcolor)["']/i.test(text))
        .map(([text]) => problem(path, 'style', text)),
      // A part can give only a calculated value to its style, for example `{ '--value': 0.4 }`.
      ...matchesIn(code, /(?:style=\{\{|(?=\{[^{}]*\}\s*as CSSProperties)\{)([^{}]*)\}/g)
        .filter(([, values = '']) => /(^|,)\s*(?!'--)['"\w-]+\s*[:,]/.test(`${values},`))
        .map(([text]) => problem(path, 'style', text)),
    ]),
  ];
};

/** Biome finds a text between 2 tags. This check finds the other texts. */
const checkTexts: Check = (files) =>
  inViews(files, /\.tsx?$/).flatMap(([path, text]) => {
    // Only the owner of the code sees the message of an error.
    const code = text.replace(/new Error\([^)]*\)/g, '');
    const parameters =
      /\b(?:aria-label|label|title|text|alt|placeholder|empty|more|all)\s*[:=]\s*\{?\s*/;
    const ofParameters = matchesIn(
      code,
      new RegExp(`${parameters.source}('[^'\\n]*'|"[^"\\n]*"|\`[^\`]*\`)`, 'g'),
    ).flatMap(([, literal = '']) => literalsIn(literal).filter((words) => /\p{L}/u.test(words)));
    const sentences = literalsIn(code).filter((words) =>
      /\p{L}\s+\p{L}|^\p{Lu}\p{Ll}/u.test(words),
    );
    return [...new Set([...ofParameters, ...sentences])].map((words) => ({
      path,
      message: `This text is not in the label table: ${words}`,
    }));
  });

const checkIdentifiers: Check = (files) => {
  const tables = [...files.keys()].filter(
    (path) => path.startsWith('tables/') && !TABLES_OF_THE_CODE.test(path),
  );
  const names = new Map(tables.flatMap((path) => idsIn(files, path).map((id) => [id, path])));
  const code = inSource(files, /\.tsx?$/);
  // The code uses these words also for other functions. For example, "fleet" is an area, a use of an
  // answer, and a label. Only a comparison with an identifier is then an error.
  const otherWords = new Set([
    ...idsIn(files, 'tables/labels.json'),
    ...idsIn(files, 'tables/pages.json'),
    ...rowsIn(files, 'tables/form.json').flatMap(({ use, type }) => [use, type]),
    ...[...files.keys()].flatMap((path) => path.split(/[/.]/)),
    ...code.flatMap(([, text]) =>
      matchesIn(text, /(?<=\|\s*)'(\w+)'|'(\w+)'(?=\s*\|)/g).map(
        ([, first, last]) => first ?? last,
      ),
    ),
  ]);
  return code.flatMap(([path, text]) => {
    const compared = matchesIn(text, /(?:\w*Id|\bid)\s*[!=]==\s*'(\w+)'|\w+Id\s*[:=]\s*'(\w+)'/g);
    const ids = [
      ...matchesIn(text, /'(\w+)'/g).flatMap(([, id = '']) => (otherWords.has(id) ? [] : id)),
      ...compared.map(([, first, last]) => first ?? last ?? ''),
    ];
    return [...new Set(ids)]
      .filter((id) => names.has(id))
      .map((id) => ({
        path,
        message: `The code contains the identifier "${id}" of ${names.get(id)}.`,
      }));
  });
};

/** The functions that get the identifier of a row, and the table with that row. */
const FUNCTIONS_WITH_ID: readonly (readonly [name: RegExp, table: string])[] = [
  [/\b(?:label|messageOf)\(([^{}()]*)/g, 'labels'],
  [/\blimit\(([^{}()]*)/g, 'limits'],
  [/\bfind\(register, 'limits',([^{}()]*)/g, 'limits'],
  [/\b(?:addressOf|openPage)\(([^{},()]*)/g, 'pages'],
];

const checkRows: Check = (files) => {
  const code = inSource(files, /\.tsx?$/);
  const missing = FUNCTIONS_WITH_ID.flatMap(([pattern, table]) => {
    const ids = idsIn(files, `tables/${table}.json`);
    return code.flatMap(([path, text]) =>
      matchesIn(text, pattern)
        .flatMap(([, parameters = '']) => matchesIn(parameters, /'(\w+)'/g))
        .map(([, id = '']) => id)
        .filter((id) => !ids.includes(id))
        .map((id) => ({ path, message: `There is no row "${id}" in tables/${table}.json.` })),
    );
  });
  const path = 'tables/labels.json';
  const notInUse = idsIn(files, path)
    .filter((id) => !code.some(([, text]) => text.includes(`'${id}'`)))
    .map((id) => ({ path, message: `The label "${id}" is not in use.` }));
  return [...missing, ...notInUse];
};

const checkPages: Check = (files) => {
  const path = 'tables/pages.json';
  const ids = idsIn(files, path);
  const moduleOf = (id: string) => `src/view/pages/${id}.tsx`;
  const modules = inSource(files, /^src\/view\/pages\/\w+\.tsx$/);
  return [
    ...ids
      .filter((id) => !files.has(moduleOf(id)))
      .map((id) => ({ path, message: `The page "${id}" has no module.` })),
    ...modules
      .filter(([module]) => !ids.some((id) => moduleOf(id) === module))
      .map(([module]) => ({ path: module, message: 'This page has no row in the page table.' })),
    ...modules
      .filter(([, code]) => !/^export function Page\(/m.test(code))
      .map(([module]) => ({ path: module, message: 'This page must export the function "Page".' })),
  ];
};

const checkStyles: Check = (files) => {
  const all = literalsIn(
    inSource(files, /\.tsx?$/)
      .map(([, code]) => code)
      .join('\n'),
  );
  return inSource(files, /\.module\.css$/).flatMap(([path, code]) => {
    const part = files.get(path.replace('.module.css', '.tsx')) ?? '';
    const styles = new Set(matchesIn(code, /\.([a-z]\w*)/gi).map(([, name = '']) => name));
    const used = matchesIn(part, /\bcss\.(\w+)/g).map(([, name = '']) => name);
    const isUsed = (name: string) =>
      used.includes(name) || (part.includes('css[') && all.includes(name));
    return [
      ...used
        .filter((name) => !styles.has(name))
        .map((name) => ({ path, message: `There is no style "${name}".` })),
      ...[...styles]
        .filter((name) => !isUsed(name))
        .map((name) => ({ path, message: `The style "${name}" is not in use.` })),
    ];
  });
};

/** Compares the names in the styles with the names that the selected theme gives. */
const checkThemeNames: Check = (files) => {
  const { theme: id } = JSON.parse(files.get('themes/selected.json') ?? '{}');
  const path = `themes/${id}/theme.json`;
  const text = files.get(path);
  if (text === undefined) return [{ path, message: 'This theme is missing.' }];
  const theme: Theme = JSON.parse(text);
  const values = namesOf(theme, { width: 0, pixels: 1, highContrast: false });
  const namesIn = (pattern: RegExp) =>
    inSource(files, /\.(css|tsx)$/).flatMap(([from, code]) =>
      matchesIn(code, pattern).map(([, name = '']) => [from, name] as const),
    );
  const used = namesIn(/var\((--[\w-]+)/g);
  // A part can also make a name for itself.
  const local = new Set(namesIn(/['\s](--[\w-]+)'?:/g).map(([, name]) => name));
  return [
    ...used
      .filter(([, name]) => !values.has(name) && !local.has(name))
      .map(([from, name]) => ({ path: from, message: `The theme does not give "${name}".` })),
    ...[...values.keys()]
      .filter((name) => !used.some(([, other]) => other === name))
      .filter((name) => ![...values.values()].some((value) => value.includes(`var(${name})`)))
      .map((name) => ({ path, message: `No style uses "${name}".` })),
  ];
};

/** Finds modules, functions, and values that no other module uses. An exported type can be only for a result. */
const checkUse: Check = (files) => {
  const code = [...files].filter(([path]) => /\.tsx?$/.test(path));
  const isPage = (path: string) => /^src\/view\/pages\/\w+\.tsx$/.test(path);
  return inSource(files, /\.(tsx?|css)$/)
    .filter(([path]) => !isPage(path) && path !== 'src/main.tsx')
    .flatMap(([path, text]) => {
      const readers = code.filter(([from, other]) =>
        readingsIn(from, other).some(({ target }) => target === path),
      );
      if (readers.length === 0) return [{ path, message: 'No module uses this module.' }];
      return matchesIn(text, /^export (?:async )?(?:function|const|class) (\w+)/gm)
        .map(([, name = '']) => name)
        .filter((name) => !readers.some(([, other]) => new RegExp(`\\b${name}\\b`).test(other)))
        .map((name) => ({ path, message: `No module uses the exported item "${name}".` }));
    });
};

const CHECKS: readonly Check[] = [
  checkLayers,
  checkModel,
  checkAppearance,
  checkTexts,
  checkIdentifiers,
  checkRows,
  checkPages,
  checkStyles,
  checkThemeNames,
  checkUse,
];

/** `files` contains the code, the tables, and the themes. */
export function checkCode(files: Files): Problem[] {
  return CHECKS.flatMap((check) => check(files));
}
