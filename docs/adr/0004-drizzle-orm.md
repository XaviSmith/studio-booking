# 4. Drizzle ORM for schema, queries and migrations

- **Status:** Accepted
- **Date:** 2026-12-07

## Context

Keeping studios apart relies on Postgres row-level security ([ADR 6](0006-tenant-isolation-with-row-level-security.md)), so the data layer has to make policies and roles easy to define, review and migrate. The app deploys to serverless functions, and queries should stay close enough to SQL that their behavior and cost are easy to reason about.

## Decision

Use Drizzle ORM and drizzle-kit for the schema, queries and migrations.

- Stay on the stable 0.45 line. Move to 1.0 in a dedicated PR once it's released as final.
- The SQL migration files that drizzle-kit generates are the source of truth.

## Consequences

- Row-level security policies and roles are defined next to their tables in the TypeScript schema and generated into SQL migrations.
- Queries read like SQL, which makes them easy to review.
- The runtime is small and there's no code-generation step.
- The 1.0 release candidates still include breaking changes (as of November 2026), so the upgrade is a planned task rather than a routine bump.
- Because the generated SQL is the source of truth, another ORM could adopt the existing migrations ([ADR 7](0007-keep-the-data-layer-swappable.md)).

## Alternatives considered

- **Prisma:** the most widely installed TypeScript ORM (roughly 2.5 million weekly npm downloads to Drizzle's 900,000, as of April 2026), with a friendly higher-level API and Prisma Studio. It wasn't chosen for two reasons:
  - Row-level security needs raw SQL migrations plus client extensions.
  - Prisma 8 is a release candidate with a changed query API (as of November 2026), so a new project would start in the middle of a migration.
- **Kysely or raw SQL:** fine for queries, but schema and migrations would need more hand-written tooling.

## Revisit if

Prisma 8 ships as stable and its API suits the team better, or Drizzle 1.0 stalls.

## Sources

- [Drizzle vs Prisma, updated November 2026](https://makerkit.dev/blog/tutorials/drizzle-vs-prisma)
- [Drizzle ORM: row-level security](https://orm.drizzle.team)
- [Prisma's comparison with Drizzle](https://prisma.io/docs/orm/more/comparisons/prisma-and-drizzle)
