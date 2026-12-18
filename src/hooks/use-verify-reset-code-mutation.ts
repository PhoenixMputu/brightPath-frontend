"use client";

import { useMutation } from "@tanstack/react-query";

import { verifyResetCode } from "@/services/auth";

// Step 2: checks the code; the API then sets the reset cookie.
export function useVerifyResetCodeMutation() {
  return useMutation({ mutationFn: verifyResetCode });
}
