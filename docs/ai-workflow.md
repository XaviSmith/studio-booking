# How this repo uses Claude

Claude Code plans, writes, reviews and maintains much of this code. The app itself never calls a model ([ADR 2](adr/0002-no-ai-calls-at-runtime.md)). This page explains the setup, the rules it follows, and the guardrails added along the way.

## Rules

1. **A person approves every merge.** Branch protection on `main` requires passing CI and an approving review.
2. **Small pull requests.** One issue per branch, with Conventional Commit messages.
3. **Decisions are written down.** Changing anything an [ADR](adr/) covers starts with a new ADR.
4. **Every guardrail has a story.** Each hook or rule added to the setup gets a row in the guardrail log below, saying what went wrong before it existed.
5. **AI help is visible.** Commits made with Claude keep their `Co-Authored-By` trailer.

## Setup

| Piece                | Where                                                                                                                 | What it does                                                                                                                                                                                                                         |
| -------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Project instructions | `CLAUDE.md`, `apps/web/CLAUDE.md`, and `packages/db/CLAUDE.md` with the data model                                    | Commands, conventions and a never-touch list, scoped to each area                                                                                                                                                                    |
| Shared plugin        | [claude-toolkit](https://github.com/XaviSmith/claude-toolkit), installed at project scope and pinned to a release tag | Reviewer and security-reviewer agents; review, release, ADR, PR-description and guardrail-log skills; general guardrail hooks                                                                                                        |
| Repo skills          | `.claude/skills/`, each added with the feature it covers                                                              | `db-migration`, `new-endpoint`, `stripe-webhook`, `seed-demo`, `e2e-test`                                                                                                                                                            |
| Repo agent           | `.claude/agents/rls-auditor.md`, added with the data model                                                            | Read-only check that every new table has row-level security, policies and an integration test                                                                                                                                        |
| Hooks                | `.claude/settings.json`, scripts in `.claude/hooks/`                                                                  | Prettier and Oxlint after every edit, with Oxlint's findings sent back to Claude; blocks edits to the lockfile and to committed migrations, and Playwright file writes outside `.playwright-mcp/`; typecheck at the end of each turn |
| Permissions          | `.claude/settings.json`                                                                                               | Allows the pnpm scripts and Docker Compose; denies reading env files, Playwright's code-running and upload tools, the Vercel CLI, unpinned shadcn, and creating or pushing release tags; `gh api` always asks                        |
| MCP servers          | `.mcp.json`                                                                                                           | Playwright, to click through flows in the local app; its pages are untrusted input. Stripe in test mode joins with payments, its key read from the environment                                                                       |
| CI                   | `.github/workflows/claude.yml`, `claude-review.yml`                                                                   | `@claude` in issues and PRs; AI review on PRs labeled `ai-review`                                                                                                                                                                    |

The plugin's agents are limited to Read, Grep and Glob, so Claude Code enforces that they can't change code.

## The loop

```mermaid
flowchart LR
  issue[Issue] --> plan[Plan posted<br/>on the issue]
  plan --> code[Branch and code,<br/>hooks on every edit]
  code --> pr[Pull request]
  pr --> ci[CI]
  pr --> ai[AI review<br/>on request]
  ci --> human[Human review]
  ai --> human
  human --> merge[Merge]
```

## Agent brief

Any Claude session working in this repo starts from this brief:

```
You're working in studio-booking. Read CLAUDE.md, docs/architecture.md and docs/adr/ first.

- Follow the ADRs. To change one, propose a new ADR before writing code.
- The app never calls an AI model at runtime.
- One issue at a time, on its own branch. Post a short plan on the issue before coding.
- Database code goes only in packages/db. Every new studio table needs row-level
  security policies and an integration test.
- Check current documentation before using APIs that change often: Next.js,
  Better Auth, Drizzle, Claude Code.
- Small PRs with Conventional Commit messages. Never push to main or merge.
- When something goes wrong and a guardrail is added, add a row to the guardrail
  log in docs/ai-workflow.md.
```

## Guardrail log

| Date       | What went wrong                                                                                                                                                                                                                                                                  | Guardrail added                                                                                                                                              | Where                                                                   |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| 2026-12-21 | Added before any database code to prevent: Drizzle or a Postgres driver imported outside `packages/db`, which would turn an ORM or host change into a rewrite ([ADR 7](adr/0007-keep-the-data-layer-swappable.md)).                                                              | ESLint's `no-restricted-imports` rejects `drizzle-orm`, `drizzle-kit`, `pg`, `postgres` and `@neondatabase/*` everywhere except `packages/db`.               | `eslint.config.mjs`                                                     |
| 2026-12-21 | Added with the scaffold to prevent: a hand-edited `pnpm-lock.yaml` drifting from `package.json`, and edits to `apps/web/AGENTS.md`, which `next dev` overwrites.                                                                                                                 | A "Never edit by hand" list in `CLAUDE.md`, and Prettier skips `apps/web/AGENTS.md`.                                                                         | `CLAUDE.md`, `.prettierignore`                                          |
| 2026-12-21 | The scaffold's review found that the ADR 7 rule let `drizzle-zod`, `drizzle-seed` and dynamic `import()` through, and that turning the rule on in Oxlint would have switched it off without any error.                                                                           | The rules now cover `drizzle-*` and `import()`, sit after Oxlint's block, and `pnpm test:lint` checks them in every `pnpm check`.                            | `eslint.config.mjs`, `tests/lint/database-imports.test.mjs`             |
| 2026-12-21 | The scaffold's review found that `CLAUDE.md` told agents to run `pnpm dlx shadcn@latest`, an unpinned download of a CLI that reads `.env*` files.                                                                                                                                | `CLAUDE.md` now gives the locked CLI through `pnpm --filter … exec` and forbids `shadcn@latest`.                                                             | `CLAUDE.md`                                                             |
| 2026-12-21 | Added before any migration exists to prevent: editing a migration that may already have run, which leaves every database that ran it out of step with the code, and hand edits to `pnpm-lock.yaml`.                                                                              | A PreToolUse hook blocks edits to `pnpm-lock.yaml` and to committed files in `packages/db/migrations/`.                                                      | `.claude/hooks/protect-files.mjs`, `tests/hooks/protect-files.test.mjs` |
| 2026-12-21 | Added with the Claude setup to prevent: PRs failing CI on formatting or lint, and lint errors that surface only after Claude has moved on.                                                                                                                                       | A PostToolUse hook runs Prettier and Oxlint on each edited file and sends Oxlint's findings back to Claude.                                                  | `.claude/hooks/format-and-lint.mjs`                                     |
| 2026-12-21 | Added with the Claude setup to prevent: Claude ending a turn with type errors in the code.                                                                                                                                                                                       | A Stop hook typechecks through Turborepo and, when that fails, keeps Claude working for one more turn.                                                       | `.claude/hooks/typecheck.mjs`                                           |
| 2026-12-21 | Added before any secrets or deploys exist to prevent: a session reading env files, deploying with the Vercel CLI, running an unpinned shadcn, or starting a release by pushing a tag.                                                                                            | Deny rules in the project's Claude Code permissions.                                                                                                         | `.claude/settings.json`                                                 |
| 2026-12-21 | Added with the Playwright MCP server to prevent: Claude's browser leaving the local app for pages that could carry instructions aimed at it.                                                                                                                                     | Playwright MCP runs with `--allowed-origins http://localhost:3000` and an in-memory profile (`--isolated`); Playwright notes this isn't a security boundary. | `.mcp.json`                                                             |
| 2026-12-21 | The Claude setup's security review found that Playwright MCP turns on `browser_run_code_unsafe`, which its own description calls RCE-equivalent, and that its file tools can read `apps/web/.env.local` or overwrite hook scripts; Bash and Read rules don't apply to MCP tools. | Deny rules for Playwright's code-running, upload and drop tools, a PreToolUse hook that keeps its file writes in `.playwright-mcp/`, and `--no-webmcp`.      | `.claude/settings.json`, `.claude/hooks/protect-files.mjs`, `.mcp.json` |
| 2026-12-21 | The same review found the claude-toolkit plugin installed from its default branch, so any push there would change the hooks and skills that run in this repo's sessions.                                                                                                         | The marketplace source is pinned to the `toolkit--v0.1.0` tag.                                                                                               | `.claude/settings.json`                                                 |
| 2026-12-21 | The same review found that the deny rules let through `npx vercel@latest`, `pnpm dlx shadcn add`, `git push --mirror`, `git update-ref` on tags and tag-creating `gh api` calls, and that `git push * v*` also blocked branches such as `validate-slots`.                        | Wider deny patterns, release tags matched as `v` and a digit, and `gh api` always asks.                                                                      | `.claude/settings.json`                                                 |
| 2026-12-21 | The same review found that the Stop hook would report `nullnull` as type errors if `pnpm` couldn't start, and that only the protect-files hook had tests, none of them against real Git.                                                                                         | The Stop hook reports a failed start without blocking, and `pnpm check` tests all three hooks, including a committed migration in a temporary Git repo.      | `.claude/hooks/typecheck.mjs`, `tests/hooks/`                           |
