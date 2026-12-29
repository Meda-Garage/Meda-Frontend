import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { QUERY_KEYS } from '@/constants';
import { useLogout } from '@/hooks/useAuth';
import api from '@/lib/axios';
import { createQueryClient } from '@/lib/queryClient';
import { errorBody, fakeAdapter } from '../helpers/mock-adapter';

const user = { id: 'u1', fullName: 'A', phoneMasked: 'x', role: 'admin', status: 'active' };

function setup() {
  const queryClient = createQueryClient();
  queryClient.setQueryData(QUERY_KEYS.SESSION, user);
  queryClient.setQueryData(['orders'], [{ id: 'o1' }]);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, ...renderHook(() => useLogout(), { wrapper }) };
}

describe('useLogout', () => {
  const originalAdapter = api.defaults.adapter;
  afterEach(() => {
    api.defaults.adapter = originalAdapter;
  });

  it("clears the session and every other user's cached data", async () => {
    const adapter = fakeAdapter(() => ({ status: 200, data: { success: true, data: null } }));
    api.defaults.adapter = adapter;
    const { queryClient, result } = setup();

    act(() => result.current.mutate());

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(adapter.calls[0]?.url).toBe('/auth/logout');
    expect(queryClient.getQueryData(QUERY_KEYS.SESSION)).toBeNull();
    expect(queryClient.getQueryData(['orders'])).toBeUndefined();
  });

  it('still signs out in the UI when the request fails', async () => {
    api.defaults.adapter = fakeAdapter(() => ({
      status: 500,
      data: errorBody(500, 'INTERNAL_ERROR'),
    }));
    const { queryClient, result } = setup();

    act(() => result.current.mutate());

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(queryClient.getQueryData(QUERY_KEYS.SESSION)).toBeNull();
  });
});
