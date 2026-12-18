import { z } from "zod";

// Messages are translation keys from the `validation` namespace,
// resolved in the UI so errors follow the user's locale.

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, { error: "emailRequired" })
  .max(254, { error: "emailTooLong" })
  .pipe(z.email({ error: "emailInvalid" }));

export const loginSchema = z.object({
  email: emailField,
  // Not trimmed and no strength rules: the API checks it as typed.
  password: z
    .string()
    .min(1, { error: "passwordRequired" })
    .max(128, { error: "passwordTooLong" }),
});

/** Body of POST /auth/login. */
export type LoginInput = z.infer<typeof loginSchema>;

// Password rules from the API (RegisterDto): 8-128 chars, upper, lower, digit.
export const passwordRules = {
  length: (value: string) => value.length >= 8,
  uppercase: (value: string) => /[A-Z]/.test(value),
  lowercase: (value: string) => /[a-z]/.test(value),
  digit: (value: string) => /\d/.test(value),
} as const;

/**
 * Normalizes a phone number to E.164, as the API expects.
 * Removes spaces, dashes, dots and parentheses; "00" becomes "+";
 * a local DRC number starting with 0 gets the +243 prefix.
 */
export function normalizePhone(value: string) {
  const digits = value.replace(/[\s\-.()]/g, "");
  if (digits.startsWith("00")) return `+${digits.slice(2)}`;
  if (digits.startsWith("0")) return `+243${digits.slice(1)}`;
  if (/^243\d/.test(digits)) return `+${digits}`;
  return digits;
}

const nameField = (requiredKey: string) =>
  z
    .string()
    .trim()
    .min(1, { error: requiredKey })
    .max(100, { error: "nameTooLong" });

// Not trimmed, as on the API side.
const passwordField = z
  .string()
  .min(8, { error: "passwordTooShort" })
  .max(128, { error: "passwordTooLong" })
  .refine(
    (value) =>
      passwordRules.uppercase(value) &&
      passwordRules.lowercase(value) &&
      passwordRules.digit(value),
    { error: "passwordWeak" },
  );

const passwordPair = z.object({
  password: passwordField,
  confirmPassword: z.string().min(1, { error: "confirmPasswordRequired" }),
});

export const registerSchema = z
  .object({
    firstName: nameField("firstNameRequired"),
    lastName: nameField("lastNameRequired"),
    email: emailField,
    phone: z
      .string()
      .trim()
      .min(1, { error: "phoneRequired" })
      .transform(normalizePhone)
      .pipe(z.string().regex(/^\+[1-9]\d{7,14}$/, { error: "phoneInvalid" })),
    // Id of a province from GET /provinces.
    provinceId: z.string().min(1, { error: "provinceRequired" }),
    city: z
      .string()
      .trim()
      .min(1, { error: "cityRequired" })
      .max(100, { error: "cityTooLong" }),
    password: passwordField,
    // Form only: never sent to the API.
    confirmPassword: passwordPair.shape.confirmPassword,
  })
  .refine((values) => values.password === values.confirmPassword, {
    error: "passwordMismatch",
    path: ["confirmPassword"],
    // Compare as soon as both passwords are valid, even if other fields
    // (name, city, ...) still have errors.
    when: (payload) => passwordPair.safeParse(payload.value).success,
  });

/** Values typed in the form (before normalization). */
export type RegisterFormValues = z.input<typeof registerSchema>;
/** Validated form values (trimmed, lowercased email, E.164 phone). */
export type RegisterInput = z.output<typeof registerSchema>;
/** Body of POST /auth/register. */
export type RegisterPayload = Omit<RegisterInput, "confirmPassword">;

/** Length of the verification code sent by email. */
export const VERIFICATION_CODE_LENGTH = 6;

export const verifyEmailSchema = z.object({
  email: emailField,
  code: z
    .string()
    .regex(/^\d{6}$/, { error: "codeInvalid" }),
});

/** Body of POST /auth/verify-email. */
export type VerifyEmailInput = z.output<typeof verifyEmailSchema>;

/** Body of POST /auth/verify-login: same shape as verify-email. */
export const verifyLoginSchema = verifyEmailSchema;
export type VerifyLoginInput = z.output<typeof verifyLoginSchema>;

/** Body of POST /auth/forgot-password. */
export const forgotPasswordSchema = z.object({ email: emailField });
export type ForgotPasswordInput = z.output<typeof forgotPasswordSchema>;

/** Body of POST /auth/verify-reset-code: same shape as verify-email. */
export const verifyResetCodeSchema = verifyEmailSchema;
export type VerifyResetCodeInput = z.output<typeof verifyResetCodeSchema>;

const newPasswordPair = z.object({
  newPassword: passwordField,
  // Form only: never sent to the API.
  confirmPassword: passwordPair.shape.confirmPassword,
});

/** New password form: same rules as at registration, typed twice. */
export const resetPasswordSchema = newPasswordPair.refine(
  (values) => values.newPassword === values.confirmPassword,
  {
    error: "passwordMismatch",
    path: ["confirmPassword"],
    // Compare only once both fields are valid on their own.
    when: (payload) => newPasswordPair.safeParse(payload.value).success,
  },
);
export type ResetPasswordFormValues = z.input<typeof resetPasswordSchema>;
/** Body of POST /auth/reset-password. */
export type ResetPasswordPayload = { newPassword: string };

/** The verify-email form only asks for the code: the email comes from signup. */
export const verificationCodeSchema = verifyEmailSchema.pick({ code: true });
export type VerificationCodeInput = z.output<typeof verificationCodeSchema>;
