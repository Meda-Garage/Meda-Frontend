import { describe, expect, it } from 'vitest';
import { readCookie } from '@/lib/cookies';

describe('readCookie', () => {
  it('finds a cookie by exact name', () => {
    expect(readCookie('csrf', 'a=1; csrf=abc%3D%3D; xcsrf=no')).toBe('abc==');
  });

  it('keeps "=" inside the value', () => {
    expect(readCookie('csrf', 'csrf=a=b')).toBe('a=b');
  });

  it('returns undefined when the cookie is missing', () => {
    expect(readCookie('csrf', 'xcsrf=1; other=2')).toBeUndefined();
    expect(readCookie('csrf', '')).toBeUndefined();
  });
});
