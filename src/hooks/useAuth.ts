import { useMutation, useQueryClient } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/constants';
import api from '@/lib/axios';
import type { LoginCredentials, LoginResult } from '@/types';

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (credentials: LoginCredentials) => {
      const { data } = await api.post<LoginResult>('/auth/login/password', credentials);
      return data;
    },
    onSuccess: (result) => {
      if ('user' in result) queryClient.setQueryData(QUERY_KEYS.SESSION, result.user);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSettled: () => {
      // Sign out in the UI even if the request failed: the cookies may already be gone.
      queryClient.setQueryData(QUERY_KEYS.SESSION, null);
      // Drop every other cached response, so the next user never sees this user's data.
      // (Not queryClient.clear(): that would also drop the session query the route guard watches.)
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== QUERY_KEYS.SESSION[0],
      });
    },
  });
}
