// One ESLint config for the whole repo. Oxlint runs first (`pnpm lint`), and the last block turns
// off every ESLint rule that Oxlint already checks, so nothing runs twice (ADR 8).
import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import oxlint from 'eslint-plugin-oxlint';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    settings: {
      next: { rootDir: 'apps/web/' },
    },
  },
  {
    // ADR 7: only packages/db talks to the database, so the ORM or host can change in one place.
    ignores: ['packages/db/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'drizzle-orm',
                'drizzle-orm/*',
                'drizzle-kit',
                'pg',
                'postgres',
                '@neondatabase/*',
              ],
              message:
                'Database code lives in packages/db (ADR 7). Call one of its named functions instead.',
            },
          ],
        },
      ],
    },
  },
  ...oxlint.buildFromOxlintConfigFile('./.oxlintrc.json'),
  globalIgnores([
    '**/.next/**',
    '**/out/**',
    '**/build/**',
    '**/coverage/**',
    '**/.turbo/**',
    '**/next-env.d.ts',
  ]),
]);
