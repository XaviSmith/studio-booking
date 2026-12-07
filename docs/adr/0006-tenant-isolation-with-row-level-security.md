# 6. Keep studios apart with Postgres row-level security

- **Status:** Accepted
- **Date:** 2026-12-07

## Context

All studios share one database. A single query that forgets its studio filter must not be able to return another studio's data.

## Decision

- Every studio-owned table has row-level security enabled and forced, with a policy that compares the row's `studio_id` to a per-transaction setting.
- `packages/db` exposes `withStudio(studioId, fn)`. It opens a transaction, sets `app.studio_id` locally, and runs the queries inside it.
- The app connects as a database role without `BYPASSRLS`. Migrations run as a separate role.
- Within a studio, role checks in the app decide who can see or change what.

```sql
alter table bookings enable row level security;
alter table bookings force row level security;

create policy studio_isolation on bookings
  using (studio_id = current_setting('app.studio_id', true))
  with check (studio_id = current_setting('app.studio_id', true));
```

```ts
// packages/db, sketch
export function withStudio<T>(studioId: string, fn: (tx: Transaction) => Promise<T>) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.studio_id', ${studioId}, true)`);
    return fn(tx);
  });
}
```

## Consequences

- A query run without `withStudio` sees no rows, so the failure is visible and safe.
- Because the setting is local to the transaction, it can't leak between requests on a pooled connection.
- Every studio query runs inside a transaction, which adds a small overhead.
- The public booking page resolves the studio from its URL slug and uses the same mechanism.
- Every new table needs a policy. The `rls-auditor` agent and the integration tests check that each one has it.

## Alternatives considered

- **A `WHERE studio_id = …` filter in every query, with no database rule:** one missed filter leaks data.
- **A separate database or schema per studio:** stronger isolation, but too heavy to operate at this scale.
- **Supabase-style policies based on `auth.uid()`:** they depend on Supabase Auth ([ADR 5](0005-better-auth-with-organizations.md)).

## Revisit if

A studio needs stronger isolation guarantees, such as for regulated data.
