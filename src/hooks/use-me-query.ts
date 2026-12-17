"use client";

import { useQuery } from "@tanstack/react-query";

import { ApiError } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";
import { getMe } from "@/services/users";

/**
 * The signed-in user. Seeded by the protected layout on the server, so pages
 * under (protected) get it right away. A 401 here means the session could
 * not be renewed: the fetch client already tried once.
 */
export function useMeQuery() {
  return useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: async () => (await getMe()).data,
    retry: (failureCount, error) =>
      !(error instanceof ApiError && error.status < 500) && failureCount < 2,
  });
}
