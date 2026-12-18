import { apiFetch, refreshSession } from "@/lib/api-client";
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterPayload,
  ResetPasswordPayload,
  VerifyEmailInput,
  VerifyLoginInput,
  VerifyResetCodeInput,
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
 * POST /auth/forgot-password, step 1: emails a 6-digit reset code. Answers
 * the same whether or not the account exists. Calling it again resends.
 */
export function forgotPassword(input: ForgotPasswordInput) {
  return apiFetch<MessageResponse>("/auth/forgot-password", {
    method: "POST",
    body: { email: input.email },
  });
}

/**
 * POST /auth/verify-reset-code, step 2: consumes the code. The API sets the
 * httpOnly password_reset_token cookie (10 minutes) used by step 3.
 */
export function verifyResetCode(input: VerifyResetCodeInput) {
  return apiFetch<MessageResponse>("/auth/verify-reset-code", {
    method: "POST",
    body: { email: input.email, code: input.code },
  });
}

/**
 * POST /auth/reset-password, step 3: sets the new password and signs the
 * user out everywhere. No session is opened: sign in again afterwards.
 */
export function resetPassword(input: ResetPasswordPayload) {
  return apiFetch<MessageResponse>("/auth/reset-password", {
    method: "POST",
    body: { newPassword: input.newPassword },
  });
}

/**
 * POST /auth/logout: ends this device's session and clears both session
 * cookies. Succeeds even when the session had already ended.
 */
export function logout() {
  return apiFetch<MessageResponse>("/auth/logout", { method: "POST" });
}

/**
 * POST /auth/refresh: renews the session from the refresh_token cookie.
 * Resolves to false when the user has to sign in again. Shared with the
 * fetch client, which also calls it after a 401.
 */
export function refresh() {
  return refreshSession();
}
