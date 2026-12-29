import type { Page, Route } from '@playwright/test';

const APP_ORIGIN = 'http://localhost:4173';
export const API = 'http://localhost:3000/api/v1';

export const fakeUser = {
  id: '6f1c2b3a-0000-4000-8000-000000000001',
  fullName: 'Abebe Kebede',
  phoneMasked: '+251 9•• ••• 678',
  role: 'admin',
  status: 'active',
};

const cors = {
  'access-control-allow-origin': APP_ORIGIN,
  'access-control-allow-credentials': 'true',
  'access-control-allow-headers': 'Content-Type, X-CSRF-Token, Accept',
  'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
};

/** Replies like the real API: the envelope from docs/05-api-spec.md 5.1, with CORS headers. */
export async function reply(route: Route, status: number, body: object) {
  if (route.request().method() === 'OPTIONS') {
    await route.fulfill({ status: 204, headers: cors });
    return;
  }
  await route.fulfill({
    status,
    headers: { ...cors, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export const ok = (data: unknown) => ({ statusCode: 200, success: true, message: 'OK', data });

export const apiError = (statusCode: number, errorCode: string) => ({
  statusCode,
  success: false,
  message: errorCode,
  errorCode,
  details: [],
  requestId: 'e2e-request',
});

/** Every API call answers 401 unless a test routes it first. */
export async function signedOut(page: Page) {
  await page.route(`${API}/**`, (route) => reply(route, 401, apiError(401, 'UNAUTHENTICATED')));
}
