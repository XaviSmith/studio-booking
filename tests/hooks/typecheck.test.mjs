// Tests for .claude/hooks/typecheck.mjs. Each test puts a fake `pnpm` first on PATH, so they run
// in milliseconds and never depend on the real typecheck.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const hook = join(root, '.claude/hooks/typecheck.mjs');

let bins;

/** A directory holding a fake `pnpm` that prints `output` and exits with `status`. */
function fakePnpm(name, { status, output }) {
  const dir = join(bins, name);
  const script = join(dir, 'pnpm');
  mkdirSync(dir);
  writeFileSync(script, `#!/bin/sh\necho "pnpm $*"\necho "${output}"\nexit ${status}\n`);
  chmodSync(script, 0o755);
  return dir;
}

/** Run the hook as Claude Code does, with `path` as the only PATH entry. */
const run = (input, path) =>
  spawnSync(process.execPath, [hook], {
    cwd: root,
    input: JSON.stringify(input),
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: root, PATH: path },
  });

describe('the typecheck hook', () => {
  let failing;
  let passing;
  let empty;
  before(() => {
    bins = mkdtempSync(join(tmpdir(), 'typecheck-hook-'));
    failing = fakePnpm('failing', { status: 2, output: 'src/a.ts(1,7): error TS2322: bad' });
    passing = fakePnpm('passing', { status: 0, output: 'Tasks: 2 successful' });
    empty = join(bins, 'empty');
    mkdirSync(empty);
  });
  after(() => rmSync(bins, { recursive: true, force: true }));

  test('lets Claude stop when the hook has already blocked once', () => {
    // The failing pnpm proves the guard works: without it, this would exit 2.
    assert.equal(run({ stop_hook_active: true }, failing).status, 0);
  });

  test('exits 2 with the errors when the typecheck fails', () => {
    const result = run({ stop_hook_active: false }, failing);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /^Typecheck failed/);
    assert.match(result.stderr, /pnpm typecheck/);
    assert.match(result.stderr, /error TS2322/);
  });

  test('exits 0 when the typecheck passes', () => {
    assert.equal(run({ stop_hook_active: false }, passing).status, 0);
  });

  test("reports, without blocking, when pnpm can't run", () => {
    const result = run({ stop_hook_active: false }, empty);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /^Couldn't run pnpm typecheck/);
    assert.doesNotMatch(result.stderr, /Typecheck failed/);
  });
});
