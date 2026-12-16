import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { edit, rowIn, sampleFiles } from './sample.ts';

const top = mkdtempSync(join(tmpdir(), 'form-'));
after(() => rmSync(top, { recursive: true }));

const files = edit(sampleFiles(), 'tables/form.json', (form) => {
  rowIn(form, 'alliance').endDate = '2026-12-16';
});
for (const [path, text] of files) {
  mkdirSync(dirname(join(top, path)), { recursive: true });
  writeFileSync(join(top, path), text);
}

const { status, stdout } = spawnSync('node', [resolve('tools/form.ts')], {
  cwd: top,
  encoding: 'utf8',
});
const [emptyForm = [], example = []] = stdout
  .trimEnd()
  .split('\n\n## Example\n\n')
  .map((part) => part.split('\n'));

test('the empty form has one line for each question that applies', () => {
  assert.equal(status, 0);
  const [title, , ...lines] = emptyForm;
  assert.equal(title, '## Airline form');
  assert.equal(lines.length, 11);
  assert.equal(lines[0], '- **Discord name:**');
  assert.equal(lines[1], '- **Airline name:**');
  assert.equal(lines[4], '- **Country:** *(2-letter ISO code, for example US or CA)*');
  assert.equal(lines[5], '- **Airline type:** *(ULCC, LCC, Hybrid, FSC, Luxury)*');
  assert.equal(
    lines.at(-1),
    '- **Full route list:** *(GCMap format, for example LIS-OPO/FAO/FNC)* *(voluntary)*',
  );
});

test('the example has an answer for each question, and a list if there are more lines', () => {
  assert.equal(example.filter((line) => line.startsWith('- **')).length, 11);
  assert.ok(example.includes('- **Country:** PT'));
  const fleet = example.findIndex((line) => line.startsWith('- **Aircraft'));
  assert.deepEqual(example.slice(fleet + 1, fleet + 3), ['  - A20N: 6', '  - AT76: 3']);
});
