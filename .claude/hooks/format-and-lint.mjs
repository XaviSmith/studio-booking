// PostToolUse hook: after Claude edits a file, format it with Prettier, then run Oxlint on it.
// Oxlint's findings go back to Claude (exit 2, on stderr) so it fixes them straight away, instead
// of finding out from `pnpm lint` or CI. Prettier is best effort; `pnpm format:check` backstops it.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';

let input = '';
for await (const chunk of process.stdin) input += chunk;

let filePath;
try {
  filePath = JSON.parse(input).tool_input?.file_path;
} catch {
  process.exit(0);
}
if (typeof filePath !== 'string') process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
// Absolute, so a path can never be read as a command-line option.
const file = resolve(root, filePath);
const fromRoot = relative(root, file);
// Leave other repos' files and anything that no longer exists alone.
if (fromRoot.startsWith('..') || isAbsolute(fromRoot) || !existsSync(file)) process.exit(0);

const bin = (name) => join(root, 'node_modules', '.bin', name);

if (
  /\.(c|m)?(j|t)sx?$|\.(json|jsonc|md|mdx|css|ya?ml)$/.test(file) &&
  existsSync(bin('prettier'))
) {
  // .prettierignore still applies to explicit paths.
  spawnSync(bin('prettier'), ['--write', '--ignore-unknown', file], { cwd: root, stdio: 'ignore' });
}

if (/\.(c|m)?(j|t)sx?$/.test(file) && existsSync(bin('oxlint'))) {
  const lint = spawnSync(bin('oxlint'), ['--deny-warnings', file], { cwd: root, encoding: 'utf8' });
  if (lint.status !== 0) {
    process.stderr.write(
      `Oxlint found problems in ${fromRoot}. Fix them:\n${lint.stdout}${lint.stderr}`,
    );
    process.exit(2);
  }
}
