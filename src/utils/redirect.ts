/**
 * Reads the page to return to after sign-in from router state.
 * Only same-app paths are allowed ("/orders"), never "//evil.com" or "https://…",
 * so the redirect cannot send the user to another site.
 */
export function safeRedirectPath(state: unknown, fallback: string): string {
  const from = (state as { from?: { pathname?: unknown; search?: unknown } } | null)?.from;
  const pathname = from?.pathname;
  if (typeof pathname !== 'string' || !pathname.startsWith('/') || pathname.startsWith('//')) {
    return fallback;
  }
  const search = typeof from?.search === 'string' ? from.search : '';
  return `${pathname}${search}`;
}
