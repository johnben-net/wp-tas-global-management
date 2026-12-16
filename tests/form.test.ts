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

function linesOfForm(...parameters: string[]): readonly string[] {
  const { status, stdout } = spawnSync('node', [resolve('tools/form.ts'), ...parameters], {
    cwd: top,
    encoding: 'utf8',
  });
  assert.equal(status, 0);
  return stdout.trimEnd().split('\n');
}

test('the empty form has one line for each question that applies', () => {
  const [title, , ...lines] = linesOfForm();
  assert.equal(title, '## Airline form');
  assert.equal(lines.length, 11);
  assert.equal(lines[0], '- **Discord name:**');
  assert.equal(lines[1], '- **Airline name:**');
  assert.equal(lines[3], '- **Airline ICAO code:** *(3 letters)*');
  assert.equal(lines[5], '- **Airline type:** *(ULCC, LCC, Hybrid, FSC, Luxury)*');
  assert.equal(
    lines.at(-1),
    '- **Full route list:** *(GCMap format, for example LIS-OPO/FAO/FNC)* *(voluntary)*',
  );
});

test('the example has an answer for each question, and a list if there are more lines', () => {
  const lines = linesOfForm('--example');
  assert.equal(lines[0], '## Example');
  assert.ok(lines.includes('- **Country:** Portugal'));
  const fleet = lines.findIndex((line) => line.startsWith('- **Aircraft'));
  assert.deepEqual(lines.slice(fleet + 1, fleet + 3), ['  - A20N: 6', '  - AT76: 3']);
});
