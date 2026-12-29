import { describe, expect, it } from 'vitest';
import { parseEnv } from '@/config/env';

describe('parseEnv', () => {
  it('accepts a valid config and fills defaults', () => {
    const env = parseEnv({ VITE_API_URL: 'http://localhost:3000/api/v1' });
    expect(env).toEqual({
      VITE_API_URL: 'http://localhost:3000/api/v1',
      VITE_APP_NAME: 'Meda Garage',
      VITE_APP_ENV: 'development',
    });
  });

  it('rejects a missing or bad API URL', () => {
    expect(() => parseEnv({})).toThrow(/VITE_API_URL/);
    expect(() => parseEnv({ VITE_API_URL: 'not a url' })).toThrow(/VITE_API_URL/);
    expect(() => parseEnv({ VITE_API_URL: 'javascript:alert(1)' })).toThrow(/VITE_API_URL/);
  });

  it('rejects an unknown app env', () => {
    expect(() =>
      parseEnv({ VITE_API_URL: 'https://api.example.com', VITE_APP_ENV: 'prod' })
    ).toThrow(/VITE_APP_ENV/);
  });

  it('requires https in production', () => {
    expect(() =>
      parseEnv({ VITE_API_URL: 'http://api.example.com/api/v1', VITE_APP_ENV: 'production' })
    ).toThrow(/https/);
    expect(
      parseEnv({ VITE_API_URL: 'https://api.example.com/api/v1', VITE_APP_ENV: 'production' })
        .VITE_APP_ENV
    ).toBe('production');
  });
});
