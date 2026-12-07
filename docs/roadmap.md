# Roadmap

Progress is tracked as GitHub milestones and issues. This page explains what each milestone means and when it counts as done.

## Milestone 1: Demo

A visitor can open the demo studio and book a lesson.

- [ ] Monorepo, CI, Claude Code setup and branch protection
- [ ] Sign-up, studio creation, teacher invitations and roles (Better Auth)
- [ ] Row-level security on studio tables, with integration tests
- [ ] Lesson types and weekly availability
- [ ] Public booking page with one-off bookings and cancellation
- [ ] Seeded demo studio, reset nightly
- [ ] Production deploy

**Done when:** a visitor can book a lesson in the demo studio, and integration tests prove studios can't see each other's data.

## Milestone 2: v1.0

The full booking and payment flow, with monitoring and documentation.

- [ ] Rescheduling up to a cutoff the studio sets
- [ ] Studio dashboard with upcoming lessons and unpaid invoices
- [ ] Playwright tests for booking, rescheduling and cancelling
- [ ] Invoices and Stripe Checkout (test mode), with webhooks that are safe to repeat
- [ ] Sentry error monitoring and release tracking
- [ ] Architecture diagrams, demo GIF and finished READMEs
- [ ] Release v1.0.0

**Done when:** paying with Stripe's test card marks an invoice paid exactly once, even when the webhook arrives twice.

## Milestone 3: v1.1

- [ ] Weekly recurring lessons, with tests across daylight-saving changes in two time zones
- [ ] Teacher time off and extra hours
- [ ] Audit log for bookings and invoices

## Later

- An MCP endpoint so studio owners can manage their studio from their own AI client
- An Expo mobile app for students and teachers
