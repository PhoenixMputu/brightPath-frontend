"use client";

import { useMutation } from "@tanstack/react-query";

import { resetPassword } from "@/services/auth";

// Step 3: sets the new password. No session opens, so nothing to invalidate.
export function useResetPasswordMutation() {
  return useMutation({ mutationFn: resetPassword });
}
