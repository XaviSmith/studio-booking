// PreToolUse hook: block edits to files that tools, not people, should change.
//   - pnpm-lock.yaml anywhere: pnpm writes it (`pnpm add`, `pnpm remove`).
//   - Committed files in packages/db/migrations/: they may already have run against a database,
//     so a schema change needs a new migration instead.
// Exit 2 blocks the tool call, and Claude sees the reason on stderr. Input it can't parse is
// allowed: this is a guardrail against mistakes, not a sandbox.
import { execFileSync } from 'node:child_process';
import { basename, isAbsolute, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

export const MIGRATIONS_DIR = 'packages/db/migrations/';

/** Is `path` (relative to the repo root, with forward slashes) in the HEAD commit? */
function committedInGit(root) {
  return (path) => {
    try {
      execFileSync('git', ['cat-file', '-e', `HEAD:${path}`], { cwd: root, stdio: 'ignore' });
      return true;
    } catch {
      return false;
    }
  };
}

/** Return why an edit to `filePath` should be blocked, or null to allow it. */
export function reasonToBlock(filePath, { root, isCommitted = committedInGit(root) }) {
  const fromRoot = relative(root, resolve(root, filePath));
  if (fromRoot.startsWith('..') || isAbsolute(fromRoot)) return null; // another repo's file
  const path = fromRoot.split(sep).join('/');

  if (basename(path) === 'pnpm-lock.yaml') {
    return `${path} is written by pnpm. Change dependencies with \`pnpm add\` or \`pnpm remove\` instead.`;
  }
  if (path.startsWith(MIGRATIONS_DIR) && isCommitted(path)) {
    return `${path} is a committed migration and may already have run. Change the schema in packages/db and generate a new migration instead.`;
  }
  return null;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  let filePath;
  try {
    const toolInput = JSON.parse(input).tool_input ?? {};
    filePath = toolInput.file_path ?? toolInput.notebook_path;
  } catch {
    process.exit(0);
  }
  if (typeof filePath !== 'string') process.exit(0);

  const reason = reasonToBlock(filePath, { root: process.env.CLAUDE_PROJECT_DIR ?? process.cwd() });
  if (reason) {
    process.stderr.write(`Blocked by .claude/hooks/protect-files.mjs: ${reason}\n`);
    process.exit(2);
  }
}
