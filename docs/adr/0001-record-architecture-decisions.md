# 1. Record architecture decisions

- **Status:** Accepted
- **Date:** 2026-12-07

## Context

Decisions about the stack and design need to make sense later, both to people reading the repo and to coding agents working in it. Without a written record, the reasoning behind a choice is lost and the choice gets relitigated.

## Decision

Each significant decision is recorded as a short ADR in `docs/adr/`, numbered in order, using the template below. Accepted ADRs aren't rewritten. When a new ADR supersedes an old one, only the old one's status line changes, to link to the new one.

## Consequences

- Changing a decision means writing a new ADR, which keeps the history honest.
- `CLAUDE.md` tells Claude to propose an ADR before changing anything an existing ADR covers.
- The `write-adr` skill from claude-toolkit numbers and drafts new records.

## Template

```markdown
# N. Title

- **Status:** Proposed | Accepted | Superseded by [N](link)
- **Date:** YYYY-MM-DD

## Context

What problem or constraint forces a decision.

## Decision

What we chose, stated plainly.

## Consequences

What becomes easier, what becomes harder, what we now have to maintain.

## Alternatives considered

Each option and why it wasn't chosen.

## Revisit if

The signals that would make us reopen this decision.
```
