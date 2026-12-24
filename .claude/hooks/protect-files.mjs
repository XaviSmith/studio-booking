// PreToolUse hook. It blocks:
//   - Edits to pnpm-lock.yaml anywhere: pnpm writes it (`pnpm add`, `pnpm remove`).
//   - Edits to committed files in packages/db/migrations/: they may already have run against a
//     database, so a schema change needs a new migration instead.
//   - Playwright MCP tools handing local files to a page (`paths`) or writing files (`filename`)
//     anywhere but .playwright-mcp/. Its file tools can otherwise reach every file in the repo,
//     including apps/web/.env.local and these hook scripts.
// Exit 2 blocks the tool call, and Claude sees the reason on stderr. Input it can't parse is
// allowed: this is a guardrail against mistakes, not a sandbox.
import { execFileSync } from 'node:child_process';
import { basename, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

export const MIGRATIONS_DIR = 'packages/db/migrations/';
export const PLAYWRIGHT_OUTPUT_DIR = '.playwright-mcp';

/** Is `path` (relative to the repo root, with forward slashes) in the HEAD commit? */
export function committedInGit(root) {
  return (path) => {
    try {
      execFileSync('git', ['cat-file', '-e', `HEAD:${path}`], { cwd: root, stdio: 'ignore' });
      return true;
    } catch {
      return false;
    }
  };
}

/** `target` relative to `base`, or null when it's outside `base`. */
function inside(base, target) {
  const fromBase = relative(base, target);
  return fromBase.startsWith('..') || isAbsolute(fromBase) ? null : fromBase;
}

/** Return why an edit to `filePath` should be blocked, or null to allow it. */
export function reasonToBlock(filePath, { root, isCommitted = committedInGit(root) }) {
  const fromRoot = inside(root, resolve(root, filePath));
  if (fromRoot === null) return null; // another repo's file
  const path = fromRoot.split(sep).join('/');

  if (basename(path) === 'pnpm-lock.yaml') {
    return `${path} is written by pnpm. Change dependencies with \`pnpm add\` or \`pnpm remove\` instead.`;
  }
  if (path.startsWith(MIGRATIONS_DIR) && isCommitted(path)) {
    return `${path} is a committed migration and may already have run. Change the schema in packages/db and generate a new migration instead.`;
  }
  return null;
}

/** Return why a Playwright MCP tool call should be blocked, or null to allow it. */
export function reasonToBlockBrowser(toolInput, { root }) {
  const paths = toolInput.paths ?? [];
  if (!Array.isArray(paths) || paths.length > 0) {
    return 'Playwright may not hand local files to a page in this repo.';
  }
  if (typeof toolInput.filename === 'string') {
    // Playwright resolves an explicit file name against the workspace root, which is the repo.
    const target = resolve(root, toolInput.filename);
    if (inside(join(root, PLAYWRIGHT_OUTPUT_DIR), target) === null) {
      return `Playwright may only write files inside ${PLAYWRIGHT_OUTPUT_DIR}/, not ${toolInput.filename}.`;
    }
  }
  return null;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  let toolName;
  let toolInput;
  try {
    const call = JSON.parse(input);
    toolName = call.tool_name;
    toolInput = call.tool_input ?? {};
  } catch {
    process.exit(0);
  }

  const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
  let reason = null;
  if (typeof toolName === 'string' && toolName.startsWith('mcp__playwright__')) {
    reason = reasonToBlockBrowser(toolInput, { root });
  } else {
    const filePath = toolInput.file_path ?? toolInput.notebook_path;
    if (typeof filePath === 'string') reason = reasonToBlock(filePath, { root });
  }
  if (reason) {
    process.stderr.write(`Blocked by .claude/hooks/protect-files.mjs: ${reason}\n`);
    process.exit(2);
  }
}
