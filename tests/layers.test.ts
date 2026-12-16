// The model does not read files, the time, or the network, and only one module uses Ajv.
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { test } from 'node:test';

for (const path of globSync('src/model/**/*.ts')) {
  const name = basename(path);
  const text = readFileSync(path, 'utf8');
  test(`${name} obeys the rules for the model`, () => {
    const imports = [...text.matchAll(/from '([^']+)'/g)].map((match) => match[1] ?? '');
    const external = imports.filter((source) => !source.startsWith('./'));
    assert.deepEqual(external, name === 'schema.ts' ? ['ajv/dist/2020.js'] : []);
    assert.doesNotMatch(text, /Date\.now|new Date\(\)|fetch\(|process\./);
  });
}
