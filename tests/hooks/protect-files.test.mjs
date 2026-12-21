// Tests for .claude/hooks/protect-files.mjs. `pnpm test:hooks` runs this, and `pnpm check` runs
// that.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { reasonToBlock } from '../../.claude/hooks/protect-files.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const committed = new Set(['packages/db/migrations/0000_init.sql']);
const isCommitted = (path) => committed.has(path);
const check = (filePath) => reasonToBlock(filePath, { root, isCommitted });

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

  test('asks Git by default, which knows no migration that was never committed', () => {
    assert.equal(reasonToBlock('packages/db/migrations/9999_never_committed.sql', { root }), null);
  });
});

/** Run the hook script as Claude Code does: tool call JSON on stdin. */
const run = (input) =>
  spawnSync('node', ['.claude/hooks/protect-files.mjs'], {
    cwd: root,
    input,
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: root },
  });

describe('the hook script', () => {
  test('exits 2 with the reason when it blocks an edit', () => {
    const result = run(JSON.stringify({ tool_input: { file_path: `${root}pnpm-lock.yaml` } }));
    assert.equal(result.status, 2);
    assert.match(result.stderr, /pnpm add/);
  });

  test('exits 0 for an allowed edit', () => {
    const result = run(JSON.stringify({ tool_input: { file_path: `${root}README.md` } }));
    assert.equal(result.status, 0);
  });

  test('allows input it cannot parse', () => {
    assert.equal(run('not json').status, 0);
  });
});
