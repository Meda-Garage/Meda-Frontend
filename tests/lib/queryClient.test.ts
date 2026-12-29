import { describe, expect, it } from 'vitest';
import { ApiClientError } from '@/lib/api-error';
import { createQueryClient } from '@/lib/queryClient';

const retry = createQueryClient().getDefaultOptions().queries?.retry as (
  count: number,
  error: unknown
) => boolean;

const apiError = (status: number) => new ApiClientError({ status, errorCode: 'X', message: 'x' });

describe('query client', () => {
  it('retries once for network errors and 5xx', () => {
    expect(retry(0, apiError(0))).toBe(true);
    expect(retry(0, apiError(503))).toBe(true);
    expect(retry(1, apiError(503))).toBe(false);
  });

  it('never retries 4xx', () => {
    expect(retry(0, apiError(400))).toBe(false);
    expect(retry(0, apiError(401))).toBe(false);
    expect(retry(0, apiError(404))).toBe(false);
  });

  it('never retries writes automatically', () => {
    expect(createQueryClient().getDefaultOptions().mutations?.retry).toBe(false);
  });
});
