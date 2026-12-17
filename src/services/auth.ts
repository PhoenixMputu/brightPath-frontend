import { apiFetch, refreshSession } from "@/lib/api-client";
import type {
  LoginInput,
  RegisterPayload,
  VerifyEmailInput,
  VerifyLoginInput,
} from "@/schemas/auth";
import type {
  MessageResponse,
  RegisterResponse,
  VerifyEmailResponse,
  VerifyLoginResponse,
} from "@/types/auth";

/**
 * POST /auth/login, step 1: checks the password and emails a 6-digit code.
 * No session is opened yet. Calling it again sends a new code.
 */
export function login(input: LoginInput) {
  return apiFetch<MessageResponse>("/auth/login", {
    method: "POST",
    body: { email: input.email, password: input.password },
  });
}

/**
 * POST /auth/verify-login, step 2: exchanges the code for a session.
 * The session tokens come back as httpOnly cookies, never in the body.
 */
export function verifyLogin(input: VerifyLoginInput) {
  return apiFetch<VerifyLoginResponse>("/auth/verify-login", {
    method: "POST",
    body: { email: input.email, code: input.code },
  });
}

/** POST /auth/register: creates an INACTIVE user and emails a 6-digit code. */
export function register(input: RegisterPayload) {
  // Pick the fields explicitly so form-only values never reach the API.
  const body: RegisterPayload = {
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email,
    phone: input.phone,
    provinceId: input.provinceId,
    city: input.city,
    password: input.password,
  };
  return apiFetch<RegisterResponse>("/auth/register", {
    method: "POST",
    body,
  });
}

/**
 * POST /auth/verify-email: activates the account and signs the user in.
 * The session tokens come back as httpOnly cookies, never in the body.
 */
export function verifyEmail(input: VerifyEmailInput) {
  return apiFetch<VerifyEmailResponse>("/auth/verify-email", {
    method: "POST",
    body: { email: input.email, code: input.code },
  });
}

/** POST /auth/resend-verification-code: replaces the current code. */
export function resendVerificationCode(email: string) {
  return apiFetch<MessageResponse>("/auth/resend-verification-code", {
    method: "POST",
    body: { email },
  });
}

/**
 * POST /auth/refresh: renews the session from the refresh_token cookie.
 * Resolves to false when the user has to sign in again. Shared with the
 * fetch client, which also calls it after a 401.
 */
export function refresh() {
  return refreshSession();
}
