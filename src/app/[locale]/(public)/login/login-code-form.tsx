"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlertIcon, ClockIcon, Loader2Icon } from "lucide-react";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { AuthHeading } from "@/components/layout/auth-heading";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { EXPIRY_WARNING_SECONDS, useCodeTimers } from "@/hooks/use-code-timers";
import { useLoginMutation } from "@/hooks/use-login-mutation";
import { useVerifyLoginMutation } from "@/hooks/use-verify-login-mutation";
import { useRouter } from "@/i18n/navigation";
import { ApiError } from "@/lib/api-client";
import { formatSeconds } from "@/lib/format-duration";
import { cn } from "@/lib/utils";
import {
  VERIFICATION_CODE_LENGTH,
  verificationCodeSchema,
  type LoginInput,
  type VerificationCodeInput,
} from "@/schemas/auth";
import { LOGIN_ERROR_CODES, VERIFY_LOGIN_ERROR_CODES } from "@/types/auth";

// Field errors are translation keys. Keys starting with "loginCode." come
// from the API (auth.loginCode namespace); the others are Zod keys.
const SERVER_PREFIX = "loginCode.";

type BannerKey =
  | "alreadySent"
  | "errorTooManyAttempts"
  | "errorLocked"
  | "errorSessionNotOpened"
  | "errorResendTooSoon"
  | "errorResendLimit"
  | "errorTooManyRequests"
  | "errorCodeNotSent"
  | "errorInvalid"
  | "errorNetwork"
  | "errorGeneric";

function fallbackKey(error: unknown): BannerKey {
  if (error instanceof ApiError) {
    return error.status === 400 ? "errorInvalid" : "errorGeneric";
  }
  // fetch() rejects with a TypeError when the server can't be reached.
  return error instanceof TypeError ? "errorNetwork" : "errorGeneric";
}

const linkClass =
  "cursor-pointer rounded-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:opacity-60 disabled:hover:no-underline";

type LoginCodeFormProps = {
  credentials: LoginInput;
  codeSentAt: number;
  /** The previous code was still valid when this step opened. */
  alreadySent: boolean;
  /** Where to go once signed in: an in-app path, already validated. */
  redirectTo: string;
  onCodeResent: () => void;
  /** Back to step 1, e.g. to use another account. */
  onBack: () => void;
};

/** Sign-in step 2: the 6-digit code emailed by POST /auth/login. */
export function LoginCodeForm({
  credentials,
  codeSentAt,
  alreadySent,
  redirectTo,
  onCodeResent,
  onBack,
}: LoginCodeFormProps) {
  const t = useTranslations("auth.loginCode");
  const tValidation = useTranslations("validation");
  const router = useRouter();

  const verifyMutation = useVerifyLoginMutation();
  // Resending a sign-in code means signing in again with the same password.
  const resendMutation = useLoginMutation();
  const [banner, setBanner] = useState<BannerKey | null>(
    alreadySent ? "alreadySent" : null,
  );
  const { validFor, resendIn } = useCodeTimers(codeSentAt);
  const expired = validFor === 0;

  const form = useForm<VerificationCodeInput>({
    resolver: zodResolver(verificationCodeSchema),
    defaultValues: { code: "" },
    mode: "onSubmit",
  });

  // Stay disabled after success while the page redirects.
  const isPending = verifyMutation.isPending || verifyMutation.isSuccess;

  function errorText(message: string) {
    return message.startsWith(SERVER_PREFIX)
      ? t(message.slice(SERVER_PREFIX.length))
      : tValidation(message);
  }

  /** Clears the code and shows the error under it, ready for a new try. */
  function rejectCode(key: string) {
    form.setValue("code", "");
    form.setError("code", { type: "server", message: `${SERVER_PREFIX}${key}` });
    // Inputs are disabled while the request is pending.
    setTimeout(() => form.setFocus("code"), 0);
  }

  function onSubmit({ code }: VerificationCodeInput) {
    if (expired) return;
    setBanner(null);
    verifyMutation.mutate(
      { email: credentials.email, code },
      {
        onSuccess: () => {
          toast.success(t("success"));
          router.replace(redirectTo);
        },
        onError: (error) => {
          const errorCode = error instanceof ApiError ? error.code : undefined;
          switch (errorCode) {
            case VERIFY_LOGIN_ERROR_CODES.invalid:
              return rejectCode("errorCodeIncorrect");
            case VERIFY_LOGIN_ERROR_CODES.expired:
              return rejectCode("errorCodeExpired");
            case VERIFY_LOGIN_ERROR_CODES.tooManyAttempts:
              form.setValue("code", "");
              return setBanner("errorTooManyAttempts");
            case VERIFY_LOGIN_ERROR_CODES.locked:
              return setBanner("errorLocked");
            case VERIFY_LOGIN_ERROR_CODES.sessionNotOpened:
              form.setValue("code", "");
              return setBanner("errorSessionNotOpened");
            default:
              return setBanner(fallbackKey(error));
          }
        },
      },
    );
  }

  function onResend() {
    setBanner(null);
    resendMutation.mutate(credentials, {
      onSuccess: () => {
        // Restarts both countdowns.
        onCodeResent();
        form.setValue("code", "");
        form.clearErrors("code");
        toast.success(t("codeResent"));
        setTimeout(() => form.setFocus("code"), 0);
      },
      onError: (error) => {
        const errorCode = error instanceof ApiError ? error.code : undefined;
        switch (errorCode) {
          case LOGIN_ERROR_CODES.resendTooSoon:
            return setBanner("errorResendTooSoon");
          case LOGIN_ERROR_CODES.resendLimitReached:
            return setBanner("errorResendLimit");
          case LOGIN_ERROR_CODES.locked:
            return setBanner("errorLocked");
          case LOGIN_ERROR_CODES.tooManyRequests:
            return setBanner("errorTooManyRequests");
          case LOGIN_ERROR_CODES.codeNotSent:
            return setBanner("errorCodeNotSent");
          // The password no longer matches: start over from step 1.
          case LOGIN_ERROR_CODES.invalidCredentials:
          case LOGIN_ERROR_CODES.emailNotVerified:
            return onBack();
          default:
            return setBanner(fallbackKey(error));
        }
      },
    });
  }

  const submit = form.handleSubmit(onSubmit);

  return (
    <>
      <AuthHeading
        title={t("title")}
        subtitle={t.rich("subtitle", {
          address: credentials.email,
          // Show the address so users can spot a typo.
          email: (chunks) => (
            <strong className="font-medium break-all text-foreground">
              {chunks}
            </strong>
          ),
        })}
      />

      <form noValidate onSubmit={submit}>
        <FieldGroup className="gap-5">
          {banner && (
            <div
              role={banner === "alreadySent" ? "status" : "alert"}
              className={cn(
                "flex items-start gap-2 rounded-lg border px-4 py-3 text-sm motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1 motion-safe:duration-300",
                banner === "alreadySent"
                  ? "border-border bg-muted text-muted-foreground"
                  : "border-destructive/30 bg-destructive/8 text-destructive",
              )}
            >
              <CircleAlertIcon className="mt-px size-4 shrink-0" aria-hidden />
              <p>{t(banner)}</p>
            </div>
          )}

          <Controller
            name="code"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="code">{t("codeLabel")}</FieldLabel>
                <InputOTP
                  ref={field.ref}
                  id="code"
                  name={field.name}
                  value={field.value}
                  onChange={(value) => {
                    field.onChange(value);
                    if (fieldState.invalid) form.clearErrors("code");
                  }}
                  onBlur={field.onBlur}
                  // Six digits typed or pasted: verify right away.
                  onComplete={() => submit()}
                  maxLength={VERIFICATION_CODE_LENGTH}
                  pattern={REGEXP_ONLY_DIGITS}
                  autoComplete="one-time-code"
                  autoFocus
                  disabled={isPending || expired}
                  aria-invalid={fieldState.invalid}
                  aria-describedby={cn(
                    "code-validity",
                    fieldState.invalid && "code-error",
                  )}
                  containerClassName="gap-2 sm:gap-3"
                >
                  {[
                    [0, 1, 2],
                    [3, 4, 5],
                  ].map((group, groupIndex) => (
                    <div key={groupIndex} className="contents">
                      {groupIndex > 0 && (
                        <InputOTPSeparator className="text-muted-foreground" />
                      )}
                      <InputOTPGroup>
                        {group.map((index) => (
                          <InputOTPSlot
                            key={index}
                            index={index}
                            aria-invalid={fieldState.invalid}
                            className="size-11 text-lg tabular-nums sm:size-12"
                          />
                        ))}
                      </InputOTPGroup>
                    </div>
                  ))}
                </InputOTP>

                {fieldState.error?.message && (
                  <FieldError id="code-error">
                    {errorText(fieldState.error.message)}
                  </FieldError>
                )}

                {/* Not a live region: it would be read out every second.
                    Expiry itself is announced once, below. */}
                <p
                  id="code-validity"
                  className={cn(
                    "flex items-center gap-2 text-sm tabular-nums transition-colors duration-200",
                    validFor <= EXPIRY_WARNING_SECONDS
                      ? "text-destructive"
                      : "text-muted-foreground",
                  )}
                >
                  <ClockIcon aria-hidden className="size-4 shrink-0" />
                  {expired ? (
                    <span role="status">{t("codeExpired")}</span>
                  ) : (
                    t.rich("codeValidFor", {
                      time: formatSeconds(validFor),
                      strong: (chunks) => (
                        <strong className="font-medium text-foreground">
                          {chunks}
                        </strong>
                      ),
                    })
                  )}
                </p>
                <FieldDescription className="text-xs">
                  {t("spamHint")}
                </FieldDescription>
              </Field>
            )}
          />

          {expired ? (
            <Button
              type="button"
              onClick={onResend}
              disabled={resendMutation.isPending}
              aria-busy={resendMutation.isPending}
              className="mt-1 h-11 w-full cursor-pointer rounded-lg text-base font-medium hover:bg-primary/90"
            >
              {resendMutation.isPending ? (
                <>
                  <Loader2Icon className="size-4 animate-spin" aria-hidden />
                  {t("resending")}
                </>
              ) : (
                t("resend")
              )}
            </Button>
          ) : (
            <Button
              type="submit"
              disabled={isPending}
              aria-busy={isPending}
              className="mt-1 h-11 w-full cursor-pointer rounded-lg text-base font-medium hover:bg-primary/90"
            >
              {isPending ? (
                <>
                  <Loader2Icon className="size-4 animate-spin" aria-hidden />
                  {t("submitting")}
                </>
              ) : (
                t("submit")
              )}
            </Button>
          )}
        </FieldGroup>
      </form>

      {!expired && (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          {t("noCode")}{" "}
          {resendIn > 0 ? (
            <span className="tabular-nums">
              {t("resendIn", { time: formatSeconds(resendIn) })}
            </span>
          ) : (
            <button
              type="button"
              onClick={onResend}
              disabled={resendMutation.isPending || isPending}
              className={linkClass}
            >
              {resendMutation.isPending ? t("resending") : t("resend")}
            </button>
          )}
        </p>
      )}

      <p className="mt-8 border-t border-border pt-6 text-center text-sm text-pretty text-muted-foreground">
        {t("wrongAccount")}{" "}
        <button
          type="button"
          onClick={onBack}
          disabled={isPending}
          className={linkClass}
        >
          {t("changeAccount")}
        </button>
      </p>
    </>
  );
}
