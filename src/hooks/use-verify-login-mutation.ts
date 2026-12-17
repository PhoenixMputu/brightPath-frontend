"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import { verifyLogin } from "@/services/auth";

// A successful code check opens a session: refresh anything auth-related.
export function useVerifyLoginMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: verifyLogin,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.all }),
  });
}
