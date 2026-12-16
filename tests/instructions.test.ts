// Each area and each procedure has its instruction file, and each file that they refer to is available.
import assert from 'node:assert/strict';
import { existsSync, globSync, readFileSync } from 'node:fs';
import { basename, dirname } from 'node:path';
import { test } from 'node:test';

const SKILLS = '.claude/skills';
const AREAS = `${SKILLS}/examine-airline/areas`;

test('each area has one instruction file, and no unwanted files stay', () => {
  const { rows } = JSON.parse(readFileSync('tables/areas.json', 'utf8')) as {
    rows: { id: string }[];
  };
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
