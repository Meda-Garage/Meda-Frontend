import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import api, { setSessionExpiredHandler } from '@/lib/axios';
import { ApiClientError } from '@/lib/api-error';
import { errorBody, fakeAdapter } from '../helpers/mock-adapter';

const ok = (data: unknown) => ({
  status: 200,
  data: { statusCode: 200, success: true, message: 'OK', data },
});

const clearCookies = () => {
  for (const part of document.cookie.split(';')) {
    const name = part.split('=')[0]?.trim();
    if (name) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  }
};

describe('api client', () => {
  const originalAdapter = api.defaults.adapter;
  let onExpired: ReturnType<typeof vi.fn<() => void>>;

  beforeEach(() => {
    onExpired = vi.fn<() => void>();
    setSessionExpiredHandler(onExpired);
  });

  afterEach(() => {
    api.defaults.adapter = originalAdapter;
    setSessionExpiredHandler(() => {});
    clearCookies();
  });

  it('sends cookies and uses the 15 s timeout', async () => {
    const adapter = fakeAdapter(() => ok({}));
    api.defaults.adapter = adapter;
    await api.get('/users/me');
    expect(adapter.calls[0]?.withCredentials).toBe(true);
    expect(adapter.calls[0]?.timeout).toBe(15_000);
  });

  it('unwraps the success envelope', async () => {
    api.defaults.adapter = fakeAdapter(() => ok({ id: 'u1' }));
    const { data } = await api.get('/users/me');
    expect(data).toEqual({ id: 'u1' });
  });

  it('sends X-CSRF-Token from the csrf cookie on writes only', async () => {
    document.cookie = 'csrf=token-123; path=/';
    const adapter = fakeAdapter(() => ok({}));
    api.defaults.adapter = adapter;

    await api.get('/orders');
    await api.post('/orders', {});
    await api.delete('/orders/1');

    expect(adapter.calls[0]?.headers.get('X-CSRF-Token')).toBeUndefined();
    expect(adapter.calls[1]?.headers.get('X-CSRF-Token')).toBe('token-123');
    expect(adapter.calls[2]?.headers.get('X-CSRF-Token')).toBe('token-123');
  });

  it('never sends an Authorization header (web uses cookies, not Bearer)', async () => {
    const adapter = fakeAdapter(() => ok({}));
    api.defaults.adapter = adapter;
    await api.get('/users/me');
    expect(adapter.calls[0]?.headers.get('Authorization')).toBeUndefined();
  });

  it('refreshes once on 401 and retries the request', async () => {
    let meCalls = 0;
    const adapter = fakeAdapter((config) => {
      if (config.url === '/auth/refresh') return ok({});
      meCalls += 1;
      return meCalls === 1
        ? { status: 401, data: errorBody(401, 'UNAUTHENTICATED') }
        : ok({ id: 'u1' });
    });
    api.defaults.adapter = adapter;

    const { data } = await api.get('/users/me');

    expect(data).toEqual({ id: 'u1' });
    expect(adapter.calls.map((c) => c.url)).toEqual(['/users/me', '/auth/refresh', '/users/me']);
    expect(onExpired).not.toHaveBeenCalled();
  });

  it('shares one refresh call between parallel 401s', async () => {
    const seen = new Set<string>();
    const adapter = fakeAdapter((config) => {
      const url = config.url ?? '';
      if (url === '/auth/refresh') return ok({});
      if (!seen.has(url)) {
        seen.add(url);
        return { status: 401, data: errorBody(401, 'UNAUTHENTICATED') };
      }
      return ok({ url });
    });
    api.defaults.adapter = adapter;

    const results = await Promise.all([api.get('/a'), api.get('/b'), api.get('/c')]);

    expect(results.map((r) => r.data)).toEqual([{ url: '/a' }, { url: '/b' }, { url: '/c' }]);
    expect(adapter.calls.filter((c) => c.url === '/auth/refresh')).toHaveLength(1);
  });

  it('ends the session when the refresh fails', async () => {
    api.defaults.adapter = fakeAdapter((config) =>
      config.url === '/auth/refresh'
        ? { status: 401, data: errorBody(401, 'SESSION_REUSED') }
        : { status: 401, data: errorBody(401, 'UNAUTHENTICATED') }
    );

    const error = await api.get('/users/me').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiClientError);
    expect(error).toMatchObject({ status: 401, errorCode: 'UNAUTHENTICATED' });
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it('does not retry forever when the retried request is 401 again', async () => {
    const adapter = fakeAdapter((config) =>
      config.url === '/auth/refresh'
        ? ok({})
        : { status: 401, data: errorBody(401, 'UNAUTHENTICATED') }
    );
    api.defaults.adapter = adapter;

    await expect(api.get('/users/me')).rejects.toMatchObject({ status: 401 });
    expect(adapter.calls).toHaveLength(3);
  });

  it('does not refresh for auth calls such as a wrong password', async () => {
    const adapter = fakeAdapter(() => ({
      status: 401,
      data: errorBody(401, 'INVALID_CREDENTIALS'),
    }));
    api.defaults.adapter = adapter;

    await expect(api.post('/auth/login/password', {})).rejects.toMatchObject({
      errorCode: 'INVALID_CREDENTIALS',
    });
    expect(adapter.calls).toHaveLength(1);
    expect(onExpired).not.toHaveBeenCalled();
  });

  it('turns other errors into ApiClientError', async () => {
    api.defaults.adapter = fakeAdapter(() => ({
      status: 422,
      data: errorBody(422, 'INSUFFICIENT_STOCK'),
    }));
    await expect(api.post('/orders', {})).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 422,
      errorCode: 'INSUFFICIENT_STOCK',
    });
  });
});
