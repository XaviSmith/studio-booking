// Stop hook: when Claude finishes a turn, typecheck every workspace through Turborepo. Its cache
// replays unchanged workspaces, so only the ones that changed actually run.
// On type errors, exit 2 keeps Claude working and shows it the errors. It gets one more turn to fix
// them: when `stop_hook_active` is set, this hook has already blocked once, so it lets Claude stop
// rather than loop. `pnpm check` and CI still catch anything left over.
// If the typecheck can't run at all, exit 1 reports why without blocking, so Claude isn't sent
// chasing type errors that don't exist.
import { spawnSync } from 'node:child_process';

let input = '';
for await (const chunk of process.stdin) input += chunk;

let stopHookActive = false;
try {
  stopHookActive = JSON.parse(input).stop_hook_active === true;
} catch {
  // Typecheck anyway.
}
if (stopHookActive) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const result = spawnSync('pnpm', ['typecheck'], {
  cwd: root,
  encoding: 'utf8',
  env: { ...process.env, FORCE_COLOR: '0' },
  maxBuffer: 16 * 1024 * 1024,
});
if (result.error) {
  process.stderr.write(`Couldn't run pnpm typecheck: ${result.error.message}\n`);
  process.exit(1);
}
if (result.status === 0) process.exit(0);

const output = `${result.stdout}${result.stderr}`.trim().split('\n').slice(-80).join('\n');
process.stderr.write(`Typecheck failed. Fix these errors before you finish:\n${output}\n`);
process.exit(2);
