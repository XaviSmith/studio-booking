// Tests for .claude/hooks/protect-files.mjs. `pnpm test:hooks` runs this, and `pnpm check` runs
// that.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  committedInGit,
  reasonToBlock,
  reasonToBlockBrowser,
} from '../../.claude/hooks/protect-files.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const hook = join(root, '.claude/hooks/protect-files.mjs');
const committed = new Set(['packages/db/migrations/0000_init.sql']);
const isCommitted = (path) => committed.has(path);
const check = (filePath) => reasonToBlock(filePath, { root, isCommitted });
const checkBrowser = (toolInput) => reasonToBlockBrowser(toolInput, { root });

/** Run the hook script as Claude Code does: tool call JSON on stdin. */
const run = (input, projectDir = root) =>
  spawnSync(process.execPath, [hook], {
    cwd: projectDir,
    input: typeof input === 'string' ? input : JSON.stringify(input),
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: projectDir },
  });

describe('reasonToBlock', () => {
  test('blocks the lockfile, by relative or absolute path', () => {
    assert.match(check('pnpm-lock.yaml'), /pnpm add/);
    assert.match(check(`${root}pnpm-lock.yaml`), /pnpm add/);
  });

  test('blocks a committed migration', () => {
    assert.match(check('packages/db/migrations/0000_init.sql'), /new migration/);
  });

  test('allows a migration that is not committed yet', () => {
    assert.equal(check('packages/db/migrations/0001_bookings.sql'), null);
  });

  test('allows ordinary files', () => {
    assert.equal(check('apps/web/src/app/page.tsx'), null);
    assert.equal(check('packages/db/src/schema.ts'), null);
  });

  test("leaves other repos' files alone", () => {
    assert.equal(check('../resume-mcp/pnpm-lock.yaml'), null);
  });
});

describe('committedInGit', () => {
  test('finds files in the HEAD commit and not others', () => {
    const isInHead = committedInGit(root);
    assert.equal(isInHead('package.json'), true);
    assert.equal(isInHead('packages/db/migrations/9999_never_committed.sql'), false);
  });
});

describe('the hook script on edits', () => {
  test('exits 2 with the reason when it blocks an edit', () => {
    const result = run({ tool_name: 'Edit', tool_input: { file_path: `${root}pnpm-lock.yaml` } });
    assert.equal(result.status, 2);
    assert.match(result.stderr, /pnpm add/);
  });

  test('exits 0 for an allowed edit', () => {
    const result = run({ tool_name: 'Edit', tool_input: { file_path: `${root}README.md` } });
    assert.equal(result.status, 0);
  });

  test('allows input it cannot parse', () => {
    assert.equal(run('not json').status, 0);
    assert.equal(run('null').status, 0);
    assert.equal(run({ tool_name: 'Edit', tool_input: null }).status, 0);
  });
});

describe('the hook script in a repo with a committed migration', () => {
  let repo;
  before(() => {
    repo = mkdtempSync(join(tmpdir(), 'protect-files-'));
    mkdirSync(join(repo, 'packages/db/migrations'), { recursive: true });
    writeFileSync(join(repo, 'packages/db/migrations/0000_init.sql'), 'create table t ();\n');
    const git = (...args) => execFileSync('git', args, { cwd: repo, stdio: 'ignore' });
    git('init', '--quiet');
    git('add', '.');
    git(
      '-c',
      'user.name=Test',
      '-c',
      'user.email=test@example.com',
      '-c',
      'commit.gpgsign=false',
      'commit',
      '--quiet',
      '-m',
      'init',
    );
  });
  after(() => rmSync(repo, { recursive: true, force: true }));

  test('blocks editing it', () => {
    const file_path = join(repo, 'packages/db/migrations/0000_init.sql');
    const result = run({ tool_name: 'Edit', tool_input: { file_path } }, repo);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /committed migration/);
  });

  test('allows writing a new one', () => {
    const file_path = join(repo, 'packages/db/migrations/0001_next.sql');
    assert.equal(run({ tool_name: 'Write', tool_input: { file_path } }, repo).status, 0);
  });
});

describe('reasonToBlockBrowser', () => {
  test('blocks handing local files to a page', () => {
    assert.match(checkBrowser({ paths: [`${root}apps/web/.env.local`] }), /local files/);
    assert.match(checkBrowser({ paths: 'apps/web/.env.local' }), /local files/);
  });

  test('allows an empty file list, which cancels a file chooser', () => {
    assert.equal(checkBrowser({ paths: [] }), null);
  });

  test('blocks writing outside .playwright-mcp/', () => {
    for (const filename of [
      'shot.png',
      '.claude/hooks/typecheck.mjs',
      `${root}package.json`,
      '.playwright-mcp/../package.json',
      '.playwright-mcp-evil/shot.png',
      '/tmp/shot.png',
    ]) {
      assert.match(checkBrowser({ filename }), /only write files inside/, filename);
    }
  });

  test('allows writing inside .playwright-mcp/', () => {
    assert.equal(checkBrowser({ filename: '.playwright-mcp/shot.png' }), null);
    assert.equal(checkBrowser({ filename: `${root}.playwright-mcp/run/page.md` }), null);
  });

  test('allows tool calls with no files', () => {
    assert.equal(checkBrowser({ url: 'http://localhost:3000' }), null);
  });
});

describe('the hook script on Playwright tools', () => {
  test('exits 2 when a tool would write a hook script', () => {
    const result = run({
      tool_name: 'mcp__playwright__browser_evaluate',
      tool_input: { function: '() => 1', filename: '.claude/hooks/typecheck.mjs' },
    });
    assert.equal(result.status, 2);
    assert.match(result.stderr, /only write files inside/);
  });

  test('exits 0 for an ordinary browser call', () => {
    const result = run({
      tool_name: 'mcp__playwright__browser_navigate',
      tool_input: { url: 'http://localhost:3000' },
    });
    assert.equal(result.status, 0);
  });
});
