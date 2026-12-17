"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import { refresh } from "@/services/auth";

/** Renews the session silently. `data` is false when the user must sign in. */
export function useRefreshSessionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: refresh,
    onSuccess: (renewed) => {
      if (renewed) {
        return queryClient.invalidateQueries({ queryKey: queryKeys.auth.all });
      }
    },
  });
}
