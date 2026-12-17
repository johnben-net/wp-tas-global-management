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
  .split('\n\nformExample\n\n')
  .map((part) => part.split('\n'));

test('the empty form has one line for each question that applies', () => {
  assert.equal(status, 0);
  const [title, , ...lines] = emptyForm;
  assert.equal(title, 'formTitle');
  assert.equal(lines.length, 12);
  assert.equal(lines[0], 'formQuestion question=Discord name');
  assert.match(lines[1] ?? '', /^formQuestion question=Discord user ID formNote/);
  assert.equal(lines[2], 'formQuestion question=Airline name');
  assert.equal(
    lines[5],
    'formQuestion question=Country formNote note=2-letter ISO code, for example US or CA',
  );
  assert.equal(
    lines[6],
    'formQuestion question=Airline type formNote note=ULCC, LCC, Hybrid, FSC, Luxury',
  );
  assert.equal(
    lines.at(-1),
    'formQuestion question=Full route list formNote note=GCMap format, for example LIS-OPO/FAO/FNC formNote note=voluntary',
  );
});

test('the example has an answer for each question, and a list if there are more lines', () => {
  assert.equal(example.filter((line) => line.startsWith('formQuestion ')).length, 12);
  assert.ok(example.includes('formQuestion question=Country PT'));
  const fleet = example.findIndex((line) => line.startsWith('formQuestion question=Aircraft'));
  assert.deepEqual(example.slice(fleet + 1, fleet + 3), [
    'formAnswer line=A20N: 6',
    'formAnswer line=AT76: 3',
  ]);
});
