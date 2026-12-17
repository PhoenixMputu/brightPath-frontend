"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRightIcon,
  CircleAlertIcon,
  EyeIcon,
  EyeOffIcon,
  Loader2Icon,
  LockIcon,
  MailIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useLoginMutation } from "@/hooks/use-login-mutation";
import { useResendVerificationCodeMutation } from "@/hooks/use-resend-verification-code-mutation";
import { Link, useRouter } from "@/i18n/navigation";
import { ApiError } from "@/lib/api-client";
import { loginSchema, type LoginInput } from "@/schemas/auth";
import { useVerificationStore } from "@/stores/verification-store";
import { LOGIN_ERROR_CODES, RESEND_CODE_ERROR_CODES } from "@/types/auth";

type BannerKey =
  | "errorInvalidCredentials"
  | "errorEmailNotVerified"
  | "errorResendLimit"
  | "errorLocked"
  | "errorTooManyRequests"
  | "errorCodeNotSent"
  | "errorNetwork"
  | "errorGeneric";

function bannerKey(error: unknown): BannerKey {
  if (error instanceof ApiError) {
    switch (error.code) {
      case LOGIN_ERROR_CODES.invalidCredentials:
        return "errorInvalidCredentials";
      case LOGIN_ERROR_CODES.emailNotVerified:
        return "errorEmailNotVerified";
      case LOGIN_ERROR_CODES.resendLimitReached:
        return "errorResendLimit";
      case LOGIN_ERROR_CODES.locked:
        return "errorLocked";
      case LOGIN_ERROR_CODES.tooManyRequests:
        return "errorTooManyRequests";
      case LOGIN_ERROR_CODES.codeNotSent:
        return "errorCodeNotSent";
      default:
        return error.status === 401 ? "errorInvalidCredentials" : "errorGeneric";
    }
  }
  // fetch() rejects with a TypeError when the server can't be reached.
  return error instanceof TypeError ? "errorNetwork" : "errorGeneric";
}

const linkClass =
  "cursor-pointer rounded-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:opacity-60 disabled:hover:no-underline";

type LoginFormProps = {
  defaultEmail?: string;
  /** Called once a code is on its way. `alreadySent`: one was sent under a minute ago. */
  onCodeSent: (credentials: LoginInput, alreadySent: boolean) => void;
};

/** Sign-in step 1: email and password. The API then emails a code. */
export function LoginForm({ defaultEmail = "", onCodeSent }: LoginFormProps) {
  const t = useTranslations("auth.login");
  const tValidation = useTranslations("validation");
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [banner, setBanner] = useState<BannerKey | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const loginMutation = useLoginMutation();
  const resendMutation = useResendVerificationCodeMutation();
  const startVerification = useVerificationStore((state) => state.start);

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: defaultEmail, password: "" },
    mode: "onTouched",
  });

  function onSubmit(values: LoginInput) {
    setBanner(null);
    loginMutation.mutate(values, {
      onSuccess: () => onCodeSent(values, false),
      onError: (error) => {
        if (
          error instanceof ApiError &&
          error.code === LOGIN_ERROR_CODES.resendTooSoon
        ) {
          // The password was right and a code is still on its way.
          return onCodeSent(values, true);
        }
        const key = bannerKey(error);
        setUnverifiedEmail(key === "errorEmailNotVerified" ? values.email : null);
        setBanner(key);
      },
    });
  }

  /** Account not verified yet: send a verification code and finish signup. */
  function onVerifyEmail() {
    if (!unverifiedEmail) return;
    const email = unverifiedEmail;
    const goVerify = () => {
      startVerification(email);
      router.push("/verify-email");
    };
    resendMutation.mutate(email, {
      onSuccess: goVerify,
      onError: (error) => {
        // A code sent under a minute ago is still valid: use it.
        if (
          error instanceof ApiError &&
          error.code === RESEND_CODE_ERROR_CODES.tooSoon
        ) {
          return goVerify();
        }
        setBanner(bannerKey(error));
      },
    });
  }

  const isPending =
    loginMutation.isPending || resendMutation.isPending || resendMutation.isSuccess;

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <FieldGroup className="gap-5">
        {banner && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/8 px-4 py-3 text-sm text-destructive motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1 motion-safe:duration-300"
          >
            <CircleAlertIcon className="mt-px size-4 shrink-0" aria-hidden />
            <p>
              {t(banner)}
              {banner === "errorEmailNotVerified" && (
                <>
                  {" "}
                  <button
                    type="button"
                    onClick={onVerifyEmail}
                    disabled={isPending}
                    className={linkClass}
                  >
                    {resendMutation.isPending
                      ? t("sendingVerificationCode")
                      : t("sendVerificationCode")}
                  </button>
                </>
              )}
            </p>
          </div>
        )}

        <Controller
          name="email"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="email">{t("emailLabel")}</FieldLabel>
              <div className="group/input relative">
                <MailIcon
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground transition-colors duration-200 group-focus-within/input:text-primary"
                />
                <Input
                  {...field}
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoFocus={!defaultEmail}
                  spellCheck={false}
                  placeholder={t("emailPlaceholder")}
                  aria-invalid={fieldState.invalid}
                  aria-describedby={fieldState.invalid ? "email-error" : undefined}
                  disabled={isPending}
                  className="h-11 rounded-lg pl-9 text-base md:text-sm"
                />
              </div>
              {fieldState.error?.message && (
                <FieldError id="email-error">
                  {tValidation(fieldState.error.message)}
                </FieldError>
              )}
            </Field>
          )}
        />

        <Controller
          name="password"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="password">{t("passwordLabel")}</FieldLabel>
                <Link
                  href="/forgot-password"
                  className="rounded-sm text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {t("forgotPassword")}
                </Link>
              </div>
              <div className="group/input relative">
                <LockIcon
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground transition-colors duration-200 group-focus-within/input:text-primary"
                />
                <Input
                  {...field}
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  autoFocus={Boolean(defaultEmail)}
                  placeholder={t("passwordPlaceholder")}
                  aria-invalid={fieldState.invalid}
                  aria-describedby={
                    fieldState.invalid ? "password-error" : undefined
                  }
                  disabled={isPending}
                  className="h-11 rounded-lg pr-11 pl-9 text-base md:text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? t("hidePassword") : t("showPassword")}
                  aria-pressed={showPassword}
                  aria-controls="password"
                  className="absolute top-1/2 right-1 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors duration-200 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {showPassword ? (
                    <EyeOffIcon className="size-4" aria-hidden />
                  ) : (
                    <EyeIcon className="size-4" aria-hidden />
                  )}
                </button>
              </div>
              {fieldState.error?.message && (
                <FieldError id="password-error">
                  {tValidation(fieldState.error.message)}
                </FieldError>
              )}
            </Field>
          )}
        />

        <Button
          type="submit"
          disabled={isPending}
          aria-busy={loginMutation.isPending}
          className="group/submit mt-1 h-11 w-full cursor-pointer rounded-lg text-base font-medium hover:bg-primary/90"
        >
          {loginMutation.isPending ? (
            <>
              <Loader2Icon className="size-4 animate-spin" aria-hidden />
              {t("submitting")}
            </>
          ) : (
            <>
              {t("submit")}
              <ArrowRightIcon
                aria-hidden
                className="size-4 transition-transform duration-200 group-hover/submit:translate-x-0.5"
              />
            </>
          )}
        </Button>
      </FieldGroup>
    </form>
  );
}
