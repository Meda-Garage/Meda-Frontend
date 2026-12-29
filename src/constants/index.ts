export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
} as const;

export const QUERY_KEYS = {
  SESSION: ['session'],
} as const;

/** Client timeout for every request (docs/05-api-spec.md 5.1, NFR-58). */
export const REQUEST_TIMEOUT_MS = 15_000;

/** Cookie and header names shared with the backend (docs/05-api-spec.md 5.1.1). */
export const CSRF_COOKIE = 'csrf';
export const CSRF_HEADER = 'X-CSRF-Token';

/** Error codes the client makes itself when there is no server response. */
export const CLIENT_ERROR_CODE = {
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT: 'TIMEOUT',
  UNKNOWN: 'UNKNOWN',
} as const;
