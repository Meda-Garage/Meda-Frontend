import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { describe, expect, it } from 'vitest';
import { ApiClientError, toApiClientError } from '@/lib/api-error';

const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;

const withResponse = (status: number, data: unknown, headers: Record<string, string> = {}) =>
  new AxiosError('failed', 'ERR_BAD_REQUEST', config, null, {
    status,
    statusText: '',
    data,
    headers,
    config,
  });

describe('toApiClientError', () => {
  it('reads the server error envelope', () => {
    const error = toApiClientError(
      withResponse(
        422,
        {
          statusCode: 422,
          success: false,
          message: 'Not enough stock',
          errorCode: 'INSUFFICIENT_STOCK',
          details: [{ itemId: 'x', message: 'only 2 left' }],
          requestId: 'req-9',
        },
        { 'retry-after': '5' }
      )
    );
    expect(error).toBeInstanceOf(ApiClientError);
    expect(error).toMatchObject({
      status: 422,
      errorCode: 'INSUFFICIENT_STOCK',
      requestId: 'req-9',
      retryAfterSeconds: 5,
      details: [{ itemId: 'x', message: 'only 2 left' }],
    });
  });

  it('handles a response that is not the envelope', () => {
    expect(toApiClientError(withResponse(502, '<html>bad gateway</html>'))).toMatchObject({
      status: 502,
      errorCode: 'UNKNOWN',
    });
  });

  it('marks a missing response as a network error', () => {
    const error = toApiClientError(new AxiosError('Network Error', 'ERR_NETWORK', config));
    expect(error).toMatchObject({ status: 0, errorCode: 'NETWORK_ERROR' });
  });

  it('marks a timeout', () => {
    const error = toApiClientError(new AxiosError('timeout', 'ECONNABORTED', config));
    expect(error).toMatchObject({ status: 0, errorCode: 'TIMEOUT' });
  });

  it('wraps unknown errors and passes ApiClientError through', () => {
    expect(toApiClientError(new Error('boom'))).toMatchObject({ errorCode: 'UNKNOWN' });
    const same = new ApiClientError({ status: 400, errorCode: 'X', message: 'x' });
    expect(toApiClientError(same)).toBe(same);
  });
});
