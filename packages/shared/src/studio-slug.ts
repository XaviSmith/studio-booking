import { z } from 'zod';

/**
 * A studio's slug: the `[slug]` in its public booking page, `/s/[slug]`. Lowercase letters and
 * digits in groups joined by single hyphens, so every slug is already a clean URL segment.
 */
export const studioSlugSchema = z
  .string()
  .min(3, 'Use at least 3 characters')
  .max(48, 'Use at most 48 characters')
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    'Use lowercase letters and numbers, with single hyphens between words',
  );

export type StudioSlug = z.infer<typeof studioSlugSchema>;
