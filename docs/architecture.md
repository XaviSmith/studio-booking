# Architecture

Studio Booking is a Next.js app backed by Postgres. Each studio is a tenant. For every request, the app tells the database which studio it is working for, and row-level security policies in Postgres return only that studio's rows. The app makes no AI calls while it runs; AI is used only to build and review the code ([ADR 2](adr/0002-no-ai-calls-at-runtime.md)).

## System overview

```mermaid
flowchart LR
  user([Visitor or studio member]) --> web[Next.js app on Vercel]
  web --> auth[Better Auth<br/>sessions, studios, roles]
  auth --> db[(Postgres on Neon)]
  web --> db
  web --> stripe[Stripe Checkout<br/>test mode]
  stripe -- webhook --> web
  web --> sentry[Sentry<br/>error monitoring]
```

## Code structure

```mermaid
flowchart TD
  web[apps/web] --> authpkg[packages/auth]
  web --> dbpkg[packages/db]
  web --> shared[packages/shared]
  authpkg --> dbpkg
  dbpkg --> shared
```

Only `packages/db` imports Drizzle or opens a database connection. The web app calls named functions such as `getUpcomingBookings(studioId)`, and an ESLint `no-restricted-imports` rule enforces the boundary. This keeps the ORM and the database host replaceable ([ADR 7](adr/0007-keep-the-data-layer-swappable.md)).

## Data model

```mermaid
erDiagram
  ORGANIZATION ||--o{ MEMBER : has
  MEMBER }o--|| USER : "is a"
  USER ||--o{ AVAILABILITY_RULE : "sets, as teacher"
  ORGANIZATION ||--o{ LESSON_TYPE : offers
  ORGANIZATION ||--o{ BOOKING : holds
  LESSON_TYPE ||--o{ BOOKING : "booked as"
  BOOKING }o--o| BOOKING_SERIES : "part of"
  ORGANIZATION ||--o{ INVOICE : issues
```

- Better Auth manages `user`, `session`, `organization`, `member` and `invitation`. A studio is an organization, and each member has one role: owner, teacher or student.
- Every studio-owned table carries `studio_id` (the organization's id), with row-level security enabled and forced.
- Times are stored as `timestamptz` in UTC. Each studio keeps its IANA time zone on its organization row.
- `bookings` has an exclusion constraint, so a teacher can't be double-booked even under concurrent requests.
- `stripe_events` records each processed webhook event exactly once.
- `audit_log` (milestone 3) records changes to bookings and invoices.

## Keeping each studio's data separate

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as Next.js server
  participant Au as Better Auth
  participant D as packages/db
  participant P as Postgres
  B->>A: Request, e.g. list bookings
  A->>Au: Session and active studio
  Au-->>A: user, studio_id, role
  A->>D: withStudio(studio_id, query)
  D->>P: BEGIN; set_config('app.studio_id', studio_id, true)
  D->>P: SELECT ... FROM bookings
  P-->>D: Only rows whose studio_id matches
  D->>P: COMMIT
  D-->>A: Rows
```

- Policies compare each row's `studio_id` with `current_setting('app.studio_id', true)`. If no studio is set, the setting is null and no rows match, so a missing call fails closed.
- The setting is local to the transaction, so it can't leak between requests that share a pooled connection.
- The app connects as a role without `BYPASSRLS`, and every studio table uses `FORCE ROW LEVEL SECURITY`. Migrations run as a separate role.
- Row-level security keeps studios apart. Within a studio, role checks in the app decide who can see or change what, such as who can edit availability or view invoices.
- Integration tests on a real Postgres database prove one studio can't read or change another studio's rows ([ADR 6](adr/0006-tenant-isolation-with-row-level-security.md)).

## Scheduling and time

- Teacher availability is stored as weekly rules in the studio's local time.
- Open slots are computed by pure functions in `packages/shared`, so they're unit-tested without a database.
- An exclusion constraint on `bookings` (`btree_gist` with `tstzrange(starts_at, ends_at)`) stops overlapping bookings for the same teacher.
- Weekly recurring lessons (milestone 3) are stored as a series and expanded into bookings, with tests across daylight-saving changes in two time zones.

## Payments

1. A student starts Stripe Checkout for an invoice.
2. Stripe sends `checkout.session.completed` to the webhook endpoint.
3. In one transaction, the handler inserts the event ID into `stripe_events`, whose primary key is the event ID, and marks the invoice paid. A repeated event hits the existing key, and nothing changes.

Only the webhook marks invoices paid. The redirect back from Stripe never does.

## From pull request to production

```mermaid
flowchart LR
  pr[Pull request] --> ci[CI: lint, typecheck,<br/>unit, integration, e2e]
  pr --> preview[Vercel preview<br/>+ Neon database branch]
  ci --> review[Human review<br/>+ optional AI review]
  preview --> review
  review --> merge[Merge to main]
  merge --> prod[Production deploy]
```

Branch protection on `main` requires passing CI and an approving review. How Claude takes part in this loop is described in [ai-workflow.md](ai-workflow.md).

## Running costs

The project runs on free tiers. Limits below were checked in December 2026.

| Service                                                                         | Free allowance                                                                  | Note                                                            |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| [Vercel Hobby](https://vercel.com/docs/plans/hobby)                             | 1M function invocations, 4 active CPU-hours and 100 GB transfer a month         | Personal, non-commercial use only                               |
| [Neon Free](https://neon.com/faqs/free-plan-limits-and-quotas)                  | 100 CU-hours and 1 GB of storage per project per month; 10 branches per project | Compute sleeps after 5 idle minutes and wakes on the next query |
| [Sentry Developer](https://sentry.io/pricing/)                                  | 1 user, 5,000 errors a month                                                    | Expected errors are filtered out                                |
| [GitHub Actions](https://docs.github.com/en/actions/concepts/billing-and-usage) | Free standard runners for public repositories                                   |                                                                 |
| Stripe                                                                          | Test mode                                                                       | No real payments                                                |

## Decisions

See the [decision records](adr/) for the reasoning behind each choice above.
