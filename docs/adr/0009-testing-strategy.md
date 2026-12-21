# 9. Testing strategy

- **Status:** Accepted
- **Date:** 2026-12-07

## Context

The riskiest parts of this app are leaking data between studios, double bookings, time-zone mistakes and double charges. Tests have to exercise those against a real database and real time-zone rules, not mocks.

## Decision

| Layer       | Tool                                                                     | What it covers                                                                      |
| ----------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| Unit        | Vitest, React Testing Library                                            | Slot calculation, validation schemas, components                                    |
| Integration | Vitest against real Postgres (Docker locally, a service container in CI) | Data separation between studios, the double-booking constraint, webhook idempotency |
| End to end  | Playwright                                                               | Sign-up, booking, rescheduling, cancelling and paying in a browser                  |

The data layer is never mocked in tests about data.

## Consequences

- Access-policy and constraint bugs fail in CI instead of hiding behind mocks.
- CI needs a Postgres service container, which adds about a minute to each run.
- End-to-end tests stay limited to the critical flows, so the suite stays fast and stable.
- Every new studio table ships with an integration test proving another studio can't read or change its rows.

## Alternatives considered

- **pgTAP for policy tests:** precise, but it adds a separate SQL test toolchain. Integration tests through the app's own data functions cover the same ground.
- **Jest and Cypress:** Vitest and Playwright fit the toolchain better and are where the ecosystem is moving. State of JavaScript 2025 named them the most-adopted tools, each up 14 points in usage.

## Revisit if

The end-to-end suite becomes slow or flaky enough to block pull requests.

## Sources

- [State of JavaScript 2025 awards](https://2025.stateofjs.com/en-US/awards/)
