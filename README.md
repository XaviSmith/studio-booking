# Studio Booking

Scheduling and payments for teaching studios. Teachers publish their availability, students book and pay for lessons, and the database itself keeps each studio's data separate.

**Status:** in development · [Roadmap](docs/roadmap.md) · Live demo: arrives with the first milestone

## What it does

- Studio owners create a studio, invite teachers, and set lesson types and prices.
- Teachers set their weekly availability.
- Students book lessons from the studio's public page and pay through Stripe (test mode only).
- A demo studio, reset every night, can be explored without signing up.

## Stack

| Layer                | Choice                                                                 |
| -------------------- | ---------------------------------------------------------------------- |
| Language             | TypeScript (strict)                                                    |
| Web                  | Next.js 16 (App Router, Server Components, Server Actions), React 19.2 |
| UI                   | Tailwind CSS v4, shadcn/ui                                             |
| Forms and validation | React Hook Form, Zod 4                                                 |
| Client data          | TanStack Query                                                         |
| Database             | PostgreSQL on Neon                                                     |
| ORM and migrations   | Drizzle ORM, drizzle-kit                                               |
| Auth                 | Better Auth with the organization plugin                               |
| Payments             | Stripe Checkout and webhooks (test mode)                               |
| Tests                | Vitest, React Testing Library, Playwright                              |
| Tooling              | pnpm workspaces, Turborepo, ESLint, Prettier, Oxlint, Docker Compose   |
| Monitoring           | Sentry                                                                 |
| Hosting              | Vercel                                                                 |

The reasons for each choice, and the alternatives considered, are in [docs/adr](docs/adr/).

## How it's built

The code is written with Claude Code, using a shared plugin, [claude-toolkit](https://github.com/XaviSmith/claude-toolkit), that provides review agents, team skills and guardrail hooks. Every change lands through a pull request that passes CI and gets human review.

- [Architecture](docs/architecture.md): system overview, data model, and how studio data is kept separate
- [Decisions](docs/adr/): why each part of the stack was chosen
- [AI workflow](docs/ai-workflow.md): how Claude is set up in this repo, and the log of guardrails added along the way
- [Roadmap](docs/roadmap.md): milestones and what each one includes

## Repository layout

```
apps/web/            Next.js app
packages/db/         Drizzle schema, access policies, migrations, seed data
packages/auth/       Better Auth configuration and roles
packages/shared/     Zod schemas, types, scheduling logic
tests/integration/   Tests against a real Postgres database
e2e/                 Playwright tests
docs/                Architecture, decisions, roadmap, AI workflow
.claude/             Claude Code settings, skills and agents for this repo
```

## Run it locally

Requires a current Node.js LTS release, pnpm and Docker.

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local   # fill in test-mode keys
docker compose up -d                           # local Postgres 18
pnpm db:migrate
pnpm db:seed                                   # demo studio
pnpm dev
```

## Tests

```bash
pnpm test                 # unit tests (Vitest)
pnpm test:integration     # against the local Postgres
pnpm test:e2e             # Playwright
```

## License

See [LICENSE](LICENSE).
