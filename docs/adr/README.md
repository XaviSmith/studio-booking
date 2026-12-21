# Architecture decision records

Each significant decision is recorded here as a short, numbered note. Accepted records aren't rewritten; when a later record supersedes an earlier one, only the earlier one's status line changes.

| #                                                     | Decision                                              | Status   |
| ----------------------------------------------------- | ----------------------------------------------------- | -------- |
| [1](0001-record-architecture-decisions.md)            | Record architecture decisions                         | Accepted |
| [2](0002-no-ai-calls-at-runtime.md)                   | No AI calls at runtime                                | Accepted |
| [3](0003-postgres-on-neon.md)                         | PostgreSQL hosted on Neon                             | Accepted |
| [4](0004-drizzle-orm.md)                              | Drizzle ORM for schema, queries and migrations        | Accepted |
| [5](0005-better-auth-with-organizations.md)           | Better Auth with organizations for studios and roles  | Accepted |
| [6](0006-tenant-isolation-with-row-level-security.md) | Keep studios apart with Postgres row-level security   | Accepted |
| [7](0007-keep-the-data-layer-swappable.md)            | Keep the data layer swappable                         | Accepted |
| [8](0008-eslint-prettier-oxlint.md)                   | ESLint and Prettier, with Oxlint as a fast first pass | Accepted |
| [9](0009-testing-strategy.md)                         | Testing strategy                                      | Accepted |

New records use [the template](0001-record-architecture-decisions.md#template).
