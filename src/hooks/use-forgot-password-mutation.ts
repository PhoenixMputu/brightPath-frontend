"use client";

import { useMutation } from "@tanstack/react-query";

import { forgotPassword } from "@/services/auth";

// Step 1 of the password reset: emails a code. Also used to resend it.
export function useForgotPasswordMutation() {
  return useMutation({ mutationFn: forgotPassword });
}
