import {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';

export interface FakeReply {
  status: number;
  data?: unknown;
  headers?: Record<string, string>;
}

/**
 * A fake axios adapter: no real network. `handler` gets each request and returns a reply.
 * Like the real adapters, it rejects for non-2xx statuses.
 */
export function fakeAdapter(
  handler: (config: InternalAxiosRequestConfig) => FakeReply | Promise<FakeReply>
): AxiosAdapter & { calls: InternalAxiosRequestConfig[] } {
  const calls: InternalAxiosRequestConfig[] = [];
  const adapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
    calls.push(config);
    const reply = await handler(config);
    const response: AxiosResponse = {
      data: reply.data,
      status: reply.status,
      statusText: String(reply.status),
      headers: new AxiosHeaders(reply.headers ?? {}),
      config,
    };
    if (reply.status >= 200 && reply.status < 300) return response;
    throw new AxiosError(
      `Request failed with status code ${reply.status}`,
      reply.status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
      config,
      null,
      response
    );
  };
  return Object.assign(adapter, { calls });
}

export const errorBody = (statusCode: number, errorCode: string, requestId = 'req-1') => ({
  statusCode,
  success: false,
  message: errorCode,
  errorCode,
  details: [],
  requestId,
});
