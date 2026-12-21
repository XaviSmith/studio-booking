import { describe, expect, it } from 'vitest';
import { studioSlugSchema } from './studio-slug';

describe('studioSlugSchema', () => {
  it.each(['riverside-music', 'abc', 'studio-42', 'a'.repeat(48)])('accepts %j', (slug) => {
    expect(studioSlugSchema.safeParse(slug).success).toBe(true);
  });

  it.each([
    ['too short', 'ab'],
    ['too long', 'a'.repeat(49)],
    ['uppercase', 'Riverside'],
    ['a space', 'riverside music'],
    ['a leading hyphen', '-riverside'],
    ['a trailing hyphen', 'riverside-'],
    ['a double hyphen', 'river--side'],
    ['an accented letter', 'café-music'],
    ['a slash', 'river/side'],
  ])('rejects a slug with %s', (_, slug) => {
    expect(studioSlugSchema.safeParse(slug).success).toBe(false);
  });
});
