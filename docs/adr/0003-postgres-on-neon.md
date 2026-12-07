# 3. PostgreSQL hosted on Neon

- **Status:** Accepted
- **Date:** 2026-12-07

## Context

The app needs a managed Postgres database that is free to run, survives long idle periods without manual intervention, and can give each preview deploy its own copy of the database. Sign-in is handled by Better Auth ([ADR 5](0005-better-auth-with-organizations.md)) and data access by Drizzle ([ADR 4](0004-drizzle-orm.md)), so only Postgres hosting is needed.

## Decision

Host Postgres on Neon's free plan.

- Local development uses Postgres in Docker Compose.
- Each preview deploy gets its own Neon database branch through Neon's Vercel integration.
- Production uses the main branch.

## Consequences

- Compute scales to zero after 5 idle minutes and wakes within a few hundred milliseconds on the next query. Idle periods cost nothing and need no keep-alive job.
- The first request after an idle period pays a short wake-up delay.
- Free plan limits as of December 2026: 100 CU-hours of compute and 1 GB of storage per project each month, and 10 branches per project. Hitting a monthly limit suspends compute until the next month.
- The code connects through a standard Postgres driver defined in one file, so moving to another host is mostly a connection-string change ([ADR 7](0007-keep-the-data-layer-swappable.md)).

## Alternatives considered

- **Supabase:** a strong platform with auth, storage and realtime built in. This project would use only its Postgres, though, and free Supabase projects pause after a week of low activity and must be resumed by hand.
- **Self-hosted Postgres:** not free to run, and backups become our job.

## Revisit if

The app needs file storage or realtime features, or the free limits start to constrain the demo.

## Sources

- [Neon Free plan limits](https://neon.com/faqs/free-plan-limits-and-quotas)
- [Neon vs Supabase free plans](https://neon.com/guides/neon-vs-supabase-free-plan)
- [Supabase free project pausing](https://supabase.com/docs/guides/platform/free-project-pausing)
