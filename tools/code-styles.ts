// Finds each color, font, and dimension in a style, and each name of a style or a theme that is missing.
import type { Files, Problem } from '../src/model/types.ts';
import { namesOf, themeOf } from '../src/theme/theme.ts';
import { codeIn, matchesIn, nameOf, readingsIn, textsIn, withoutComments } from './code-text.ts';

/** Only these words can be in a style with a color. All colors come from the theme. */
const WORDS_OF_COLORS = new Set(
  `none inherit currentcolor transparent underline calc to right
  linear-gradient repeating-linear-gradient conic-gradient no-repeat center contain`.split(/\s+/),
);
const WITH_COLOR =
  /color|shadow|filter|gradient|^(--|background|border|outline|fill|stroke|caret|accent|text-decoration|column-rule)/;
const TYPES_OF_LINES = /^(solid|dotted|dashed|double|groove|ridge)$/;
const WITH_FONT = /^(font|text-transform|letter-spacing|line-height)/;
/** These properties contain a number that is not a dimension, for example the position in a grid. */
const WITH_NUMBER = /^(order|z-index|flex|flex-grow|flex-shrink|grid-.*|aspect-ratio)$/;
/** These dimensions are a part of the structure, not of the appearance. */
const STRUCTURE = /^(0|1|-1|-?(1|50|100)%|100d?v[hw]|1fr)$/;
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
    if (words.some((word) => TYPES_OF_LINES.test(word))) return 'type of line';
    const unknown = words.filter((word) => !WORDS_OF_COLORS.has(word));
    if (unknown.some((word) => !/^\d|^(px|r?em|ch|ms|s)$/.test(word))) return 'color';
  }
  const isPermitted = (number: string) =>
    STRUCTURE.test(number) || (WITH_NUMBER.test(property) && /^-?2$/.test(number));
  const numbers = matchesIn(others, NUMBER).map(([number]) => number);
  return numbers.every(isPermitted) ? undefined : 'dimension';
}

/** A style contains only names. Thus, a different theme can change all the values. */
export function checkAppearance(files: Files): Problem[] {
  const problem = (path: string, name: string, text: string) => ({
    path,
    message: `This ${name} is not in a theme: ${text.trim().replace(/\s+/g, ' ')}`,
  });
  return filesIn(files, /\.css$/).flatMap(([path, code]) => [
    ...matchesIn(code, /([\w-]+)\s*:\s*([^;{}]+)(?:;|(?=\}))/g).flatMap(
      ([text, property = '', value = '']) => {
        const cause = problemOfStyle(property, value);
        return cause ? [problem(path, cause, text)] : [];
      },
    ),
    // The theme gives the widths of the screens. A selector must not count the items of a page.
    ...matchesIn(code, /(?:^|[;{}])\s*([^;{}]+)\{/g)
      .filter(([, selector = '']) =>
        matchesIn(selector, /(?<![\w-])\d*\.?\d+/g).some(([number]) => !/^[01]$/.test(number)),
      )
      .map(([, selector = '']) => problem(path, 'dimension', selector)),
  ]);
}

const filesIn = (files: Files, type: RegExp) =>
  [...files]
    .filter(([path]) => path.startsWith('src/view/') && type.test(path))
    .map(([path, text]) => [path, withoutComments(path, text)] as const);

/** Compares the names in each style file with the names that its modules use. */
export function checkStyles(files: Files): Problem[] {
  // A table can select a style. Then, only the types of the model contain its name.
  const modules = [...files].filter(([path]) => /^src\/.*\.tsx?$/.test(path));
  const texts = new Set(modules.flatMap(([path, code]) => textsIn(path, code)));
  const uses = modules.flatMap(([path, code]) =>
    readingsIn(path, code)
      .filter(({ target }) => target.endsWith('.module.css'))
      .flatMap(({ target, name }) =>
        codeIn(path, code)
          .filter(({ node }) => node.type === 'MemberExpression' && nameOf(node.object) === name)
          .map(({ node }) => ({
            path,
            target,
            name: node.computed ? null : nameOf(node.property),
          })),
      ),
  );
  return filesIn(files, /\.module\.css$/).flatMap(([path, code]) => {
    const used = uses.filter(({ target }) => target === path);
    const hasOthers = used.some(({ name }) => name === null);
    const styles = new Set(matchesIn(code, /\.([a-z]\w*)/gi).map(([, name = '']) => name));
    return [
      ...used
        .filter(({ name }) => name !== null && !styles.has(name))
        .map((use) => ({ path: use.path, message: `There is no style "${use.name}" in ${path}.` })),
      ...[...styles]
        .filter((name) => !used.some((use) => use.name === name) && !(hasOthers && texts.has(name)))
        .map((name) => ({ path, message: `The style "${name}" is not in use.` })),
    ];
  });
}

/** Compares the names in the styles with the names that the selected theme gives. */
export function checkThemeNames(files: Files): Problem[] {
  const { theme: id } = JSON.parse(files.get('themes/selected.json') ?? '{}');
  const pathOf = (theme: string) => `themes/${theme}/theme.json`;
  const path = pathOf(id);
  const theme = themeOf(id, (other) => JSON.parse(files.get(pathOf(other)) ?? 'null') ?? undefined);
  if (theme === undefined) return [{ path, message: 'This theme or its basis is missing.' }];
  const values = namesOf(theme, { width: 0, pixels: 1, highContrast: false });
  const namesIn = (pattern: RegExp) =>
    filesIn(files, /\.(css|tsx?)$/).flatMap(([from, code]) =>
      matchesIn(code, pattern).map(([, name = '']) => [from, name] as const),
    );
  const used = namesIn(/\b(?:var\(|read\(')(--[\w-]+)/g);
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
}
