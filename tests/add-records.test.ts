// Sends sample pull requests to a Git repository on this computer. This repository replaces GitHub.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import type { Files } from '../src/model/types.ts';
import { add, type Data, edit, evaluation, sampleFiles, submission } from './sample.ts';

const BEFORE = sampleFiles();
const BO = 'records/players/bo.json';
const folders: string[] = [];
after(() => {
  for (const folder of folders) rmSync(folder, { recursive: true });
});

const IDENTITY = {
  GIT_AUTHOR_NAME: 'sample',
  GIT_AUTHOR_EMAIL: 'sample@example.com',
  GIT_COMMITTER_NAME: 'sample',
  GIT_COMMITTER_EMAIL: 'sample@example.com',
  GIT_CONFIG_GLOBAL: '/dev/null',
};

function write(folder: string, files: Files): void {
  for (const [path, text] of files) {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), text);
  }
}

/** Makes a repository with the sample register and the code, and a copy of it for the work. */
function makeRepository() {
  const top = mkdtempSync(join(tmpdir(), 'register-'));
  folders.push(top);
  const [server, work] = [join(top, 'server.git'), join(top, 'work')];
  const env = { ...process.env, ...IDENTITY };
  const git = (...parameters: string[]) =>
    execFileSync('git', parameters, { cwd: work, env, encoding: 'utf8', stdio: 'pipe' }).trim();

  mkdirSync(work);
  execFileSync('git', ['init', '--quiet', '--bare', '--initial-branch=main', server], { env });
  git('init', '--quiet', '--initial-branch=main');
  for (const folder of ['src', 'tools']) cpSync(folder, join(work, folder), { recursive: true });
  // The full command does these tests also. Thus, use only the check of the data.
  // A test can write `task.sh` to change the server immediately after the check.
  writeFileSync(join(top, 'task.sh'), '');
  const scripts = { check: 'node tools/check.ts && sh ../task.sh' };
  writeFileSync(join(work, 'package.json'), JSON.stringify({ type: 'module', scripts }));
  writeFileSync(join(work, '.gitignore'), 'node_modules\n');
  symlinkSync(resolve('node_modules'), join(work, 'node_modules'));
  write(work, BEFORE);
  git('add', '.');
  git('commit', '--quiet', '-m', 'Start');
  git('remote', 'add', 'origin', server);
  git('push', '--quiet', 'origin', 'main');
  const start = git('rev-parse', 'main');

  /** Makes a pull request from the first commit, or from a different commit. */
  function open(number: number, change: () => void, from = start): string {
    git('checkout', '--quiet', '--detach', from);
    change();
    git('add', '--all');
    git('commit', '--quiet', '-m', 'Sample');
    git('push', '--quiet', 'origin', `HEAD:refs/pull/${number}/head`);
    const head = git('rev-parse', 'HEAD');
    git('checkout', '--quiet', '--detach', start);
    return head;
  }
  const openFiles = (number: number, files: Files) => open(number, () => write(work, files));

  function addRecords(number: number, head: string, account = 'pat-account') {
    const { status, stdout, stderr } = spawnSync('node', ['tools/add-records.ts'], {
      cwd: work,
      encoding: 'utf8',
      env: { ...env, PULL_REQUEST: String(number), HEAD_COMMIT: head, ACCOUNT: account },
    });
    return { status, output: stdout + stderr };
  }
  const main = () => git('ls-remote', 'origin', 'refs/heads/main').split('\t')[0] ?? '';
  const isInMain = (head: string) => {
    git('fetch', '--quiet', 'origin', 'main');
    return git('branch', '--all', '--contains', head, '--format=%(refname)').includes('/main');
  };
  return { top, work, start, git, open, openFiles, addRecords, main, isInMain };
}

const AT = '2026-12-15T10:05Z';
const change = (fields: object) => ({ ...fields, at: AT, staffId: 'pat', cause: 'Sample cause' });
const rename = (files: Files, name: string) =>
  edit(files, BO, (player: Data) => (player.discordName = name));
const withEvaluation = (): Files => {
  const sent = submission('kim-air', '2026-12-15T11:00Z');
  const areas = ['scale', 'network', 'fleet', 'world'];
  const accepted = evaluation('kim-air', sent.id, '2026-12-15T12:00Z', areas);
  const files = add(new Map(), 'records/submissions/kim-air/20261215t1100.json', sent);
  return add(files, 'records/evaluations/kim-air/20261215t1200.json', accepted);
};

test('adds a correct pull request to `main`', () => {
  const repository = makeRepository();
  const head = repository.openFiles(1, withEvaluation());
  const { status, output } = repository.addRecords(1, head);
  assert.equal(status, 0, output);
  assert.ok(repository.isInMain(head));
  assert.equal(repository.git('rev-parse', `${repository.main()}^1`), repository.start);
});

test('stops changes that are not correct, and does not change `main`', () => {
  const repository = makeRepository();
  const { work, open, openFiles, addRecords, main, start } = repository;
  const record = JSON.stringify({
    ...JSON.parse(BEFORE.get('records/audits/ubn-gru.json') ?? ''),
    id: 'link',
    staffId: 'pat',
    startedAt: AT,
  });
  const badLine = { id: 'x', '\n::set-output name=add::true': 1 };
  const errors: readonly [head: string, account: string, message: RegExp][] = [
    [openFiles(1, withEvaluation()), 'x', /not a staff member/],
    [
      openFiles(
        2,
        edit(BEFORE, 'tables/limits.json', (table) => table.rows.pop()),
      ),
      'pat-account',
      /tables\/limits.json: Only the owner/,
    ],
    [
      openFiles(3, new Map([['tools/add-records.ts', 'console.log("bad code")']])),
      'pat-account',
      /tools\/add-records.ts: Only the owner/,
    ],
    [
      openFiles(4, new Map([['.github/workflows/records.yml', 'on: push']])),
      'pat-account',
      /records.yml: Only the owner/,
    ],
    [
      open(5, () => symlinkSync(record, join(work, 'records/audits/link.json'))),
      'pat-account',
      /link.json: This must be a file, not a link/,
    ],
    [
      openFiles(6, add(new Map(), 'records/audits/x.json', badLine)),
      'pat-account',
      /x.json: .*::set-output/,
    ],
    [open(7, () => rmSync(join(work, BO))), 'pat-account', /cannot remove a record/],
  ];
  errors.forEach(([head, account, message], index) => {
    const { status, output } = addRecords(index + 1, head, account);
    assert.equal(status, 1, output);
    assert.match(output, message);
    assert.doesNotMatch(output, /^::|^bad code/m);
    assert.equal(main(), start);
  });
});

test('does not add the code of the owner automatically', () => {
  const { openFiles, addRecords, main, start } = makeRepository();
  const { status, output } = addRecords(
    1,
    openFiles(1, new Map([['src/new.ts', '']])),
    'owner-account',
  );
  assert.equal(status, 0, output);
  assert.match(output, /The owner must add it/);
  assert.equal(main(), start);
});

test('only one of 2 pull requests can use the last position for an airline', () => {
  const { openFiles, addRecords, isInMain } = makeRepository();
  const airline = (id: string) =>
    add(new Map(), `records/airlines/${id}.json`, {
      schemaVersion: 1,
      id,
      playerId: 'kim',
      startDate: '2026-12-15',
      statusChanges: [change({ statusId: 'active' })],
    });
  const [first, second] = [openFiles(1, airline('kim-two')), openFiles(2, airline('kim-three'))];
  assert.equal(addRecords(1, first).status, 0);
  const { status, output } = addRecords(2, second);
  assert.equal(status, 1);
  assert.match(output, /3 airlines, and the maximum is 2/);
  assert.ok(isInMain(first));
  assert.ok(!isInMain(second));
});

test('stops a pull request that changes the same field as a different pull request', () => {
  const { openFiles, addRecords } = makeRepository();
  const [first, second] = [
    openFiles(1, rename(BEFORE, 'bo-2')),
    openFiles(2, rename(BEFORE, 'bo-3')),
  ];
  assert.equal(addRecords(1, first).status, 0);
  const { status, output } = addRecords(2, second);
  assert.equal(status, 1);
  assert.match(output, /does not agree with a new change in `main`/);
});

test('does the checks again if `main` changes at the same time', () => {
  const { top, git, openFiles, addRecords, isInMain } = makeRepository();
  const other = openFiles(9, rename(BEFORE, 'bo-2'));
  const head = openFiles(1, withEvaluation());
  const script = `[ -e ../used ] || git --git-dir=../server.git update-ref refs/heads/main ${other}\ntouch ../used\n`;
  writeFileSync(join(top, 'task.sh'), script);
  const { status, output } = addRecords(1, head);
  assert.equal(status, 0, output);
  assert.ok(isInMain(head));
  assert.ok(isInMain(other));
  assert.equal(git('rev-list', '--count', '--merges', 'origin/main'), '1');
});
