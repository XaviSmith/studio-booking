// Checks the ADR 7 rules in eslint.config.mjs: database packages can be imported only in
// packages/db. `pnpm test:lint` runs this, and `pnpm check` runs that.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';

const eslint = new ESLint({ cwd: fileURLToPath(new URL('../..', import.meta.url)) });
const adr7Rules = new Set(['no-restricted-imports', 'no-restricted-syntax']);

/** The ADR 7 messages ESLint reports for `code` as if it were the file at `filePath`. */
async function adr7Messages(code, filePath) {
  const [result] = await eslint.lintText(`${code}\n`, { filePath });
  return result.messages.filter((message) => adr7Rules.has(message.ruleId));
}

const databaseImports = [
  "import { sql } from 'drizzle-orm';",
  "import { pgTable } from 'drizzle-orm/pg-core';",
  "import { createInsertSchema } from 'drizzle-zod';",
  "import { seed } from 'drizzle-seed';",
  "import { defineConfig } from 'drizzle-kit';",
  "import { Pool } from 'pg';",
  "import postgres from 'postgres';",
  "import { neon } from '@neondatabase/serverless';",
  "export { sql } from 'drizzle-orm';",
  "const { Pool } = await import('pg');",
  "const { drizzle } = await import('drizzle-orm/neon-http');",
  "const { neon } = await import('@neondatabase/serverless');",
];

for (const code of databaseImports) {
  test(`outside packages/db, lint rejects: ${code}`, async () => {
    for (const filePath of ['apps/web/src/example.ts', 'packages/shared/src/example.ts']) {
      const messages = await adr7Messages(code, filePath);
      assert.equal(messages.length, 1, `${filePath}: ${JSON.stringify(messages)}`);
      assert.match(messages[0].message, /ADR 7/);
    }
  });

  test(`in packages/db, lint allows: ${code}`, async () => {
    assert.deepEqual(await adr7Messages(code, 'packages/db/src/example.ts'), []);
  });
}

test('other imports are allowed everywhere', async () => {
  for (const code of [
    "import { z } from 'zod';",
    "import { studioSlugSchema } from '@studio-booking/shared';",
    "const { z } = await import('zod');",
  ]) {
    assert.deepEqual(await adr7Messages(code, 'apps/web/src/example.ts'), [], code);
  }
});
