import { describe, expect, it } from 'vitest';
import { safeRedirectPath } from '@/utils/redirect';

describe('safeRedirectPath', () => {
  it('returns the saved path with its query', () => {
    expect(safeRedirectPath({ from: { pathname: '/orders', search: '?status=placed' } }, '/')).toBe(
      '/orders?status=placed'
    );
  });

  it.each([
    null,
    undefined,
    {},
    { from: { pathname: 'https://evil.example' } },
    { from: { pathname: '//evil.example' } },
    { from: { pathname: 42 } },
  ])('falls back for %j', (state) => {
    expect(safeRedirectPath(state, '/')).toBe('/');
  });
});
