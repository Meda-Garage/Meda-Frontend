import { isAxiosError } from 'axios';
import { CLIENT_ERROR_CODE } from '@/constants';
import type { ApiErrorBody, ApiErrorDetail } from '@/types';

/**
 * One error type for every failed API call.
 * Screens choose their text from `errorCode`, never from the server `message` (NFR-54).
 */
export class ApiClientError extends Error {
  readonly status: number;
  readonly errorCode: string;
  readonly details: ApiErrorDetail[];
  readonly requestId?: string;
  readonly retryAfterSeconds?: number;

  constructor(init: {
    status: number;
    errorCode: string;
    message: string;
    details?: ApiErrorDetail[];
    requestId?: string;
    retryAfterSeconds?: number;
    cause?: unknown;
  }) {
    super(init.message, { cause: init.cause });
    this.name = 'ApiClientError';
    this.status = init.status;
    this.errorCode = init.errorCode;
    this.details = init.details ?? [];
    this.requestId = init.requestId;
    this.retryAfterSeconds = init.retryAfterSeconds;
  }
}

const isErrorBody = (value: unknown): value is ApiErrorBody =>
  typeof value === 'object' &&
  value !== null &&
  'errorCode' in value &&
  typeof (value as { errorCode: unknown }).errorCode === 'string';

const parseRetryAfter = (value: unknown): number | undefined => {
  const seconds = Number(value);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : undefined;
};

export function toApiClientError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) return error;

  if (isAxiosError(error)) {
    const response = error.response;
    if (!response) {
      const timedOut = error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT';
      return new ApiClientError({
        status: 0,
        errorCode: timedOut ? CLIENT_ERROR_CODE.TIMEOUT : CLIENT_ERROR_CODE.NETWORK_ERROR,
        message: timedOut ? 'Request timed out' : 'Network error',
        cause: error,
      });
    }

    const body: unknown = response.data;
    const retryAfterSeconds = parseRetryAfter(response.headers?.['retry-after']);
    if (isErrorBody(body)) {
      return new ApiClientError({
        status: response.status,
        errorCode: body.errorCode,
        message: body.message,
        details: body.details,
        requestId: body.requestId,
        retryAfterSeconds,
        cause: error,
      });
    }

    return new ApiClientError({
      status: response.status,
      errorCode: CLIENT_ERROR_CODE.UNKNOWN,
      message: `Request failed with status ${response.status}`,
      retryAfterSeconds,
      cause: error,
    });
  }

  return new ApiClientError({
    status: 0,
    errorCode: CLIENT_ERROR_CODE.UNKNOWN,
    message: error instanceof Error ? error.message : 'Unknown error',
    cause: error,
  });
}
