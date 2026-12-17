"use client";

import { useMutation } from "@tanstack/react-query";

import { login } from "@/services/auth";

// Step 1 only emails a code: no session yet, so nothing to invalidate.
export function useLoginMutation() {
  return useMutation({ mutationFn: login });
}
