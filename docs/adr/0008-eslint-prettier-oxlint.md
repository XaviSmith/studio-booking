# 8. ESLint and Prettier, with Oxlint as a fast first pass

- **Status:** Accepted
- **Date:** 2026-12-07

## Context

Linting and formatting run constantly: after every file Claude edits, and on every pull request. They need to be fast, and they need the React, Next.js and TypeScript rules that the ecosystem maintains as ESLint plugins.

## Decision

- ESLint (flat config) with the TypeScript, React Hooks and Next.js rule sets, and Prettier for formatting.
- Oxlint runs first, both in the post-edit hook and as the first CI step. ESLint rules that Oxlint already covers are turned off with `eslint-plugin-oxlint`, so nothing is checked twice.

## Consequences

- Feedback after each edit is fast, because Oxlint checks most rules in milliseconds.
- ESLint still catches the rules that only its plugins provide.
- There are two tools to configure instead of one.

## Alternatives considered

- **Biome:** one fast tool for linting and formatting, but with a smaller rule ecosystem, and it's less common in existing codebases. In the State of JavaScript 2025 survey, 90% of respondents used ESLint and 16% used Biome.
- **ESLint alone:** complete, but slow enough to make the post-edit hook a drag.

## Revisit if

Oxlint or Biome covers the React and Next.js rules this project relies on.

## Sources

- [State of JavaScript 2025 tool usage, collected](https://gist.github.com/tkrotoff/8e10c7d63f97b3480a98301af9e8a28e)
- [Biome vs ESLint vs Oxlint (PkgPulse)](https://www.pkgpulse.com/guides/biome-vs-eslint-vs-oxlint-2026)
