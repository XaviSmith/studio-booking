# 7. Keep the data layer swappable

- **Status:** Accepted
- **Date:** 2026-12-07

## Context

Drizzle and Neon are the right choices today ([ADR 3](0003-postgres-on-neon.md), [ADR 4](0004-drizzle-orm.md)), but either could change: Prisma 8 may become a better fit, or the app may move to a host with more platform features. A switch should take a day or two, not a rewrite.

## Decision

1. All database code lives in `packages/db`, behind named functions such as `getUpcomingBookings(studioId)`. Nothing else imports Drizzle, and an ESLint `no-restricted-imports` rule enforces this.
2. Zod schemas are hand-written in `packages/shared`, not generated from the ORM.
3. The SQL migration files are the source of truth, including access policies, the double-booking constraint and triggers.
4. One file creates the database connection with a standard Postgres driver. No other code knows which host is in use.
5. Integration tests run against plain Postgres in Docker.

## Consequences

- About one extra day of setup across the project, mostly the import rule and the connection file.
- Moving to another Postgres host is mostly a connection-string change.
- Moving to another ORM means rewriting the functions in `packages/db` and the Better Auth adapter. The rest of the app and the integration tests stay as they are, and the tests catch regressions.
- The reviewer agent flags any PR that breaks rule 1 or rule 4.

## Alternatives considered

- **Using the ORM directly in pages and Server Actions:** faster at first, but every file would change in a migration.

## Revisit if

The project settles on its long-term stack, and the boundary stops paying for itself.
