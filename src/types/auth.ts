// Shapes returned by the BrightPath API (see /docs on the backend).

import type { Province } from "@/types/province";

export type UserStatus = "ACTIVE" | "INACTIVE" | (string & {});

export type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  province: Province;
  city: string;
  /** INACTIVE until the email is verified. */
  status: UserStatus;
  createdAt: string;
};

export type RegisterResponse = {
  message: string;
  data: User;
};

export type VerifyEmailResponse = {
  message: string;
  /** The user, now ACTIVE. The session tokens are set as httpOnly cookies. */
  data: User;
};

export type MessageResponse = {
  message: string;
};

/** GET /users/me. */
export type UserResponse = {
  message: string;
  data: User;
};

/** Error codes of GET /users/me (and of every request that needs a session). */
export const ME_ERROR_CODES = {
  unauthenticated: "UNAUTHENTICATED",
  accessTokenExpired: "ACCESS_TOKEN_EXPIRED",
  /**
   * One session per user: the account signed in on another device. Renewing
   * will not help, the user must sign in again.
   */
  sessionRevoked: "SESSION_REVOKED",
  userNotFound: "USER_NOT_FOUND",
} as const;

export type VerifyLoginResponse = {
  message: string;
  /** The signed-in user. The session tokens are set as httpOnly cookies. */
  data: User;
};

/** Error codes of POST /auth/login (step 1: password check, code emailed). */
export const LOGIN_ERROR_CODES = {
  invalidCredentials: "INVALID_CREDENTIALS",
  emailNotVerified: "EMAIL_NOT_VERIFIED",
  resendTooSoon: "OTP_RESEND_TOO_SOON",
  resendLimitReached: "OTP_RESEND_LIMIT_REACHED",
  locked: "OTP_VERIFICATION_LOCKED",
  tooManyRequests: "TOO_MANY_REQUESTS",
  codeNotSent: "LOGIN_CODE_NOT_SENT",
} as const;

/**
 * Error codes of the password reset. Forgot-password always answers 200 for
 * a valid email, whether or not the account exists.
 */
export const RESET_PASSWORD_ERROR_CODES = {
  tooManyRequests: "TOO_MANY_REQUESTS",
  /** verify-reset-code: wrong, expired or used code, unknown email, locked user. */
  codeInvalid: "RESET_CODE_INVALID",
  /** verify-reset-code: right code, but the reset could not start. */
  notStarted: "PASSWORD_RESET_NOT_STARTED",
  /** reset-password: password too weak or invalid body; the token is kept. */
  validationFailed: "VALIDATION_FAILED",
  /** reset-password: reset cookie missing, expired or already used. */
  tokenInvalid: "RESET_TOKEN_INVALID",
} as const;

/** Error codes of POST /auth/verify-login (step 2: code exchanged for a session). */
export const VERIFY_LOGIN_ERROR_CODES = {
  invalid: "OTP_INVALID",
  expired: "OTP_EXPIRED",
  tooManyAttempts: "OTP_TOO_MANY_ATTEMPTS",
  locked: "OTP_VERIFICATION_LOCKED",
  sessionNotOpened: "SESSION_NOT_OPENED",
} as const;

/** Error codes the API sends in the `code` field of a register error. */
export const REGISTER_ERROR_CODES = {
  emailInUse: "EMAIL_ALREADY_IN_USE",
  phoneInUse: "PHONE_ALREADY_IN_USE",
  userExists: "USER_ALREADY_EXISTS",
  emailNotSent: "VERIFICATION_EMAIL_NOT_SENT",
  provinceNotFound: "PROVINCE_NOT_FOUND",
} as const;

/** Error codes of POST /auth/verify-email. */
export const VERIFY_EMAIL_ERROR_CODES = {
  invalid: "OTP_INVALID",
  expired: "OTP_EXPIRED",
  alreadyVerified: "EMAIL_ALREADY_VERIFIED",
  tooManyAttempts: "OTP_TOO_MANY_ATTEMPTS",
  locked: "OTP_VERIFICATION_LOCKED",
  sessionNotOpened: "SESSION_NOT_OPENED",
} as const;

/** Error codes of POST /auth/resend-verification-code. */
export const RESEND_CODE_ERROR_CODES = {
  tooSoon: "OTP_RESEND_TOO_SOON",
  limitReached: "OTP_RESEND_LIMIT_REACHED",
  locked: "OTP_VERIFICATION_LOCKED",
  emailNotSent: "VERIFICATION_EMAIL_NOT_SENT",
} as const;
