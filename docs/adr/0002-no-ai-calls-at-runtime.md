# 2. No AI calls at runtime

- **Status:** Accepted
- **Date:** 2026-12-07

## Context

The project should cost nothing to run, behave predictably, and be safe to leave open as a public demo. AI is central to how the code is built and reviewed, but that's a separate concern from what the product does.

## Decision

The running app never calls a language model. AI is used only in the development workflow: Claude Code locally, the shared claude-toolkit plugin, and Claude in CI when requested. See [ai-workflow.md](../ai-workflow.md).

## Consequences

- No per-request model costs, API keys or rate limits in production.
- Behavior is deterministic, so every feature can be covered by ordinary tests.
- Features that would need a model, such as natural-language search, are out of scope unless a later ADR changes this.
- A planned MCP endpoint would let a studio owner use the app from their own AI client. The model would run on the owner's side, so this decision still holds.

## Alternatives considered

- **In-app AI features with a hosted model:** rejected because of running costs and the risk of abuse on a public demo.

## Revisit if

A feature clearly needs a model and has a way to cap cost per user.
