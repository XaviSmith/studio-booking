# 5. Better Auth with organizations for studios and roles

- **Status:** Accepted
- **Date:** 2026-12-07

## Context

The app needs sign-up and sign-in, studios as separate tenants, invitations for teachers and students, and roles within each studio. User data should live in our own Postgres database, with no per-user fees.

## Decision

Use Better Auth with its organization plugin.

- Each studio is an organization.
- Members have one of three roles: owner, teacher or student, defined with the plugin's access control.
- Better Auth's tables live in the same database, managed through its Drizzle adapter.

## Consequences

- Users, sessions, studios and invitations all stay in our Postgres database, with no vendor lock-in and no per-user pricing.
- Invitations and role checks come with the plugin, so the app doesn't build them by hand.
- For each request, the app maps the active organization to `app.studio_id` ([ADR 6](0006-tenant-isolation-with-row-level-security.md)).
- Better Auth joined Vercel in July 2026 and also maintains Auth.js. It supports authentication for MCP clients, which the planned MCP endpoint can use.
- We own security-sensitive configuration such as cookies, CSRF protection and rate limits. The security-reviewer agent and tests cover it.

## Alternatives considered

- **Supabase Auth:** integrates tightly with row-level security, but ties sign-in to the Supabase platform ([ADR 3](0003-postgres-on-neon.md)).
- **Clerk or another hosted auth service:** fast to set up, but users live outside our database, and costs grow past the free tier.
- **Auth.js:** now maintained by the Better Auth team. Better Auth's organization plugin covers more of what this app needs.

## Revisit if

The project needs enterprise single sign-on beyond what Better Auth offers, or the library's direction changes after the acquisition.

## Sources

- [Better Auth joins Vercel](https://better-auth.com/blog/better-auth-joins-vercel)
- [Better Auth organization plugin](https://better-auth.com/docs/plugins/organization)
