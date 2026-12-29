import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/constants';
import api from '@/lib/axios';
import type { ApiClientError } from '@/lib/api-error';
import type { User } from '@/types';

/**
 * The signed-in user, read from the server (GET /users/me).
 * The server is the only source of truth for the session: the browser keeps no copy.
 * `data` is null when nobody is signed in.
 */
export function useSession() {
  return useQuery<User | null, ApiClientError>({
    queryKey: QUERY_KEYS.SESSION,
    queryFn: async () => {
      try {
        const { data } = await api.get<User>('/users/me');
        return data;
      } catch (error) {
        if ((error as ApiClientError).status === 401) return null;
        throw error;
      }
    },
    retry: false,
    staleTime: 60_000,
  });
}
