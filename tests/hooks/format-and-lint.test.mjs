// Tests for .claude/hooks/format-and-lint.mjs. They run the real Prettier and Oxlint on files in a
// temporary folder inside the repo (the hook ignores files outside it) and delete it afterwards.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const hook = join(root, '.claude/hooks/format-and-lint.mjs');

/** Run the hook as Claude Code does: tool call JSON on stdin. */
const run = (input, cwd = root) =>
  spawnSync(process.execPath, [hook], {
    cwd,
    input: typeof input === 'string' ? input : JSON.stringify(input),
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: root },
  });
const edited = (file_path, cwd) => run({ tool_name: 'Edit', tool_input: { file_path } }, cwd);

describe('the format-and-lint hook', () => {
  let dir;
  before(() => {
    dir = mkdtempSync(join(root, 'tests/hooks/tmp-'));
  });
  after(() => rmSync(dir, { recursive: true, force: true }));

  test('formats a clean file and exits 0', () => {
    const file = join(dir, 'clean.ts');
    writeFileSync(file, 'export const a   =  1\n');
    const result = edited(file);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(file, 'utf8'), 'export const a = 1;\n');
  });

  test("exits 2 with Oxlint's findings", () => {
    const file = join(dir, 'broken.ts');
    writeFileSync(file, 'export const isMissing = (x: number) => x === NaN;\n');
    const result = edited(file);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /^Oxlint found problems in tests\/hooks\/tmp-/);
    assert.match(result.stderr, /use-isnan/);
  });

  test('resolves a relative path against the repo, wherever it runs from', () => {
    const file = join(dir, 'relative.ts');
    writeFileSync(file, 'export const isMissing = (x: number) => x === NaN;\n');
    assert.equal(edited(relative(root, file), dir).status, 2);
  });

  test("leaves other repos' files alone", () => {
    const outside = mkdtempSync(join(tmpdir(), 'format-and-lint-'));
    try {
      const file = join(outside, 'broken.ts');
      const source = 'export const isMissing = (x: number) => x   ===   NaN\n';
      writeFileSync(file, source);
      assert.equal(edited(file).status, 0);
      assert.equal(readFileSync(file, 'utf8'), source);
    } finally {
      rmSync(outside, { recursive: true, force: true });
    }
  });

  test('ignores files that no longer exist', () => {
    assert.equal(edited(join(dir, 'deleted.ts')).status, 0);
  });

  test('allows input it cannot parse', () => {
    assert.equal(run('not json').status, 0);
    assert.equal(run({ tool_name: 'Edit', tool_input: { file_path: 42 } }).status, 0);
  });
});
