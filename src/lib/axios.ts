import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { env } from '@/config/env';
import { CSRF_COOKIE, CSRF_HEADER, REQUEST_TIMEOUT_MS } from '@/constants';
import { toApiClientError } from '@/lib/api-error';
import { readCookie } from '@/lib/cookies';

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Set on the retry after a refresh, so a request is retried at most once. */
    _retriedAfterRefresh?: boolean;
  }
}

/**
 * Web auth (docs/05-api-spec.md 5.1.1, D-1):
 * - The access and refresh tokens are httpOnly cookies. JavaScript never sees them,
 *   and nothing about the session is kept in localStorage or sessionStorage.
 * - `withCredentials` makes the browser send those cookies to the API.
 * - Every state-changing request sends X-CSRF-Token = the readable `csrf` cookie.
 */
const api = axios.create({
  baseURL: env.VITE_API_URL,
  timeout: REQUEST_TIMEOUT_MS,
  withCredentials: true,
  headers: { Accept: 'application/json' },
});

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const REFRESH_PATH = '/auth/refresh';

api.interceptors.request.use((config) => {
  const method = (config.method ?? 'get').toUpperCase();
  if (!SAFE_METHODS.has(method)) {
    const csrfToken = readCookie(CSRF_COOKIE);
    if (csrfToken) config.headers.set(CSRF_HEADER, csrfToken);
  }
  return config;
});

let onSessionExpired: () => void = () => {};

/** Called once when the session cannot be refreshed. The app clears its session state. */
export function setSessionExpiredHandler(handler: () => void): void {
  onSessionExpired = handler;
}

// Parallel 401s share one refresh call. Two refresh calls with the same token
// would look like token reuse to the server (doc 5, POST /auth/refresh).
let refreshInFlight: Promise<void> | null = null;

function refreshSession(): Promise<void> {
  refreshInFlight ??= api
    .post(REFRESH_PATH)
    .then(() => undefined)
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

const isAuthCall = (config?: InternalAxiosRequestConfig) =>
  (config?.url ?? '').startsWith('/auth/');

api.interceptors.response.use(
  (response) => {
    // Unwrap { statusCode, success, message, data } once, so callers get the payload.
    const body: unknown = response.data;
    if (body && typeof body === 'object' && 'success' in body && 'data' in body) {
      response.data = (body as { data: unknown }).data;
    }
    return response;
  },
  async (error: AxiosError) => {
    const config = error.config;
    const shouldRefresh =
      error.response?.status === 401 &&
      config !== undefined &&
      !config._retriedAfterRefresh &&
      !isAuthCall(config);

    if (shouldRefresh) {
      try {
        await refreshSession();
      } catch {
        onSessionExpired();
        throw toApiClientError(error);
      }
      config._retriedAfterRefresh = true;
      return api(config);
    }

    throw toApiClientError(error);
  }
);

export default api;
