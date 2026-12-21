// One ESLint config for the whole repo. Oxlint runs first (`pnpm lint`), and ESLint skips the rules
// Oxlint already checks, so nothing runs twice (ADR 8).
import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import oxlint from 'eslint-plugin-oxlint';

const databaseImportMessage =
  'Database code lives in packages/db (ADR 7). Call one of its named functions instead.';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    settings: {
      next: { rootDir: 'apps/web/' },
    },
  },
  ...oxlint.buildFromOxlintConfigFile('./.oxlintrc.json'),
  {
    // ADR 7: only packages/db talks to the database, so the ORM or host can change in one place.
    // This block comes after Oxlint's, so turning on an Oxlint rule can't switch it off, and
    // tests/lint/database-imports.test.mjs checks that it still works.
    ignores: ['packages/db/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['drizzle-*', 'pg', 'postgres', '@neondatabase/*'],
              message: databaseImportMessage,
            },
          ],
        },
      ],
      // no-restricted-imports doesn't see dynamic `import()`.
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'ImportExpression[source.value=/^(drizzle-|pg(\\/|$)|postgres(\\/|$)|@neondatabase\\/)/]',
          message: databaseImportMessage,
        },
      ],
    },
  },
  globalIgnores([
    '**/.next/**',
    '**/out/**',
    '**/build/**',
    '**/coverage/**',
    '**/.turbo/**',
    '**/next-env.d.ts',
  ]),
]);
