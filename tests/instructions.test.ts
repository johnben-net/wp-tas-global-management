// Each area and each procedure has its instruction file, and each file that they refer to is available.
// The specification refers to the tables and does not repeat their rows.
import assert from 'node:assert/strict';
import { existsSync, globSync, readFileSync } from 'node:fs';
import { basename, dirname } from 'node:path';
import { test } from 'node:test';

const SPEC = 'docs/SPEC.md';
const SKILLS = '.claude/skills';
const AREAS = `${SKILLS}/examine-airline/areas`;

const rowsOf = (table: string): { id: string; label: string }[] =>
  JSON.parse(readFileSync(`tables/${table}.json`, 'utf8')).rows;

test('the specification does not repeat a number of a table', () => {
  // A cell that contains only a number, possibly with its unit, for example "1,500 m" or "100%"
  const cell = /\| *\d[\d.,]* *(%|\p{L}+)? *(?=\|)/u;
  const limits = rowsOf('limits').map(({ id }) => `\`${id}\``);
  const copies = readFileSync(SPEC, 'utf8')
    .replaceAll(/[Ss]ections? [\d.]+/g, '')
    .split('\n')
    .filter(
      (line) => cell.test(line) || (/\d/.test(line) && limits.some((id) => line.includes(id))),
    );
  assert.deepEqual(copies, []);
});

test('the specification does not repeat a row of a table', () => {
  const [, section = ''] = readFileSync(SPEC, 'utf8').split(/^## .*Tables$|^## .*Records$/m);
  const firstCells = section
    .split('\n')
    .flatMap((line) => /^\| *([^|]+?) *\|/.exec(line)?.[1] ?? []);
  assert.ok(firstCells.length > 1);
  // The specification gives the function of each limit, because its other sections contain their names.
  const names = globSync('tables/*.json')
    .map((path) => basename(path, '.json'))
    .filter((table) => table !== 'limits' && table !== 'labels')
    .flatMap((table) => rowsOf(table).flatMap(({ id, label }) => [`\`${id}\``, label]));
  assert.deepEqual(
    firstCells.filter((cell) => names.includes(cell)),
    [],
  );
});

test('each file that the specification names is available', () => {
  const links = readFileSync(SPEC, 'utf8').matchAll(
    /\]\(\.\.\/([^)]+)\)|`(tables\/[\w-]+\.json)`/g,
  );
  const paths = [...links].map(([, link, name]) => link ?? name ?? '');
  assert.ok(paths.length > 1);
  assert.deepEqual(
    paths.filter((path) => !existsSync(path)),
    [],
  );
});

test('each area has one instruction file, and no unwanted files stay', () => {
  const rows = rowsOf('areas');
  const files = globSync(`${AREAS}/*.md`).map((path) => basename(path, '.md'));
  assert.deepEqual(files.sort(), rows.map(({ id }) => id).sort());
});

for (const path of globSync(`${SKILLS}/*/SKILL.md`)) {
  const name = basename(dirname(path));
  test(`Claude can find the procedure ${name}`, () => {
    const text = readFileSync(path, 'utf8');
    assert.match(text, new RegExp(`^---\nname: ${name}\ndescription: .+\n---\n`));
  });
}

for (const path of globSync(`${SKILLS}/**/*.md`)) {
  test(`the files in ${path.slice(SKILLS.length + 1)} are available`, () => {
    const text = readFileSync(path, 'utf8');
    const paths = text.matchAll(/`((?:\.claude|docs|records|schemas|tables|world)\/[^`]*)`/g);
    const missing = [...paths]
      .map((match) => match[1] ?? '')
      // The register has no records before the owner adds the initial data.
      .filter((file) => !file.startsWith('records/') && !existsSync(file));
    assert.deepEqual(missing, []);
  });
}

test('the tables and the schemas use only metric units', () => {
  const unit =
    /\b(feet|foot|ft|inch(es)?|yards?|(nautical |statute )?miles?|nmi|mph|knots?|kts?|pounds?|lbs?|gallons?|acres?|fahrenheit)\b/i;
  assert.match('10,000 ft', unit);
  // A name can contain one of these words. Thus, the test does not examine the names of the airports.
  const copies = globSync(['tables/*.json', 'schemas/**/*.json', 'world/sources.json'])
    .flatMap((path) =>
      readFileSync(path, 'utf8')
        .split('\n')
        .map((line) => `${path}: ${line}`),
    )
    .filter((line) => unit.test(line));
  assert.deepEqual(copies, []);
});
