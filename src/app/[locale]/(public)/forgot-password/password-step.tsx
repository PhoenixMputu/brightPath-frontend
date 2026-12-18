"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { EyeIcon, EyeOffIcon, Loader2Icon, LockIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { AuthHeading } from "@/components/layout/auth-heading";
import { FormAlert } from "@/components/shared/form-alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useResetPasswordMutation } from "@/hooks/use-reset-password-mutation";
import { useRouter } from "@/i18n/navigation";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from "@/schemas/auth";
import { RESET_PASSWORD_ERROR_CODES } from "@/types/auth";

type BannerKey =
  | "errorResetExpired"
  | "errorTooManyRequests"
  | "errorNetwork"
  | "errorGeneric";

const linkClass =
  "cursor-pointer rounded-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50";

const iconClass =
  "pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground transition-colors duration-200 group-focus-within/input:text-primary";

type PasswordStepProps = {
  /** The reset cookie expired or was used: back to step 1. */
  onRestart: () => void;
};

/**
 * Step 3: the new password. The API reads the reset cookie set at step 2,
 * signs the user out everywhere and opens no session.
 */
export function PasswordStep({ onRestart }: PasswordStepProps) {
  const t = useTranslations("auth.forgotPassword");
  const tValidation = useTranslations("validation");
  const router = useRouter();
  const mutation = useResetPasswordMutation();
  const [showPassword, setShowPassword] = useState(false);
  const [banner, setBanner] = useState<BannerKey | null>(null);

  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
    mode: "onTouched",
  });

  function onSubmit({ newPassword }: ResetPasswordFormValues) {
    setBanner(null);
    mutation.mutate(
      { newPassword },
      {
        onSuccess: () => {
          toast.success(t("success"));
          router.replace("/login");
        },
        onError: (error) => {
          if (!(error instanceof ApiError)) {
            // fetch() rejects with a TypeError when the server can't be reached.
            return setBanner(
              error instanceof TypeError ? "errorNetwork" : "errorGeneric",
            );
          }
          switch (error.code) {
            // Too weak for the API: the reset cookie is kept, try another.
            case RESET_PASSWORD_ERROR_CODES.validationFailed:
              return form.setError(
                "newPassword",
                { type: "server", message: "passwordWeak" },
                { shouldFocus: true },
              );
            case RESET_PASSWORD_ERROR_CODES.tokenInvalid:
              return setBanner("errorResetExpired");
            default:
              return setBanner(
                error.status === 429 ? "errorTooManyRequests" : "errorGeneric",
              );
          }
        },
      },
    );
  }

  // Stay disabled after success while the page redirects.
  const isPending = mutation.isPending || mutation.isSuccess;

  return (
    <>
      <AuthHeading title={t("passwordTitle")} subtitle={t("passwordSubtitle")} />

      <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <FieldGroup className="gap-5">
          {banner && (
            <FormAlert>
              {t(banner)}
              {banner === "errorResetExpired" && (
                <>
                  {" "}
                  <button type="button" onClick={onRestart} className={linkClass}>
                    {t("restart")}
                  </button>
                </>
              )}
            </FormAlert>
          )}

          <Controller
            name="newPassword"
            control={form.control}
            // Re-check the confirmation when the password changes.
            rules={{ deps: "confirmPassword" }}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="newPassword">
                  {t("newPasswordLabel")}
                </FieldLabel>
                <div className="group/input relative">
                  <LockIcon aria-hidden className={iconClass} />
                  <Input
                    {...field}
                    id="newPassword"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    autoFocus
                    placeholder={t("newPasswordPlaceholder")}
                    aria-invalid={fieldState.invalid}
                    aria-describedby={cn(
                      "newPassword-hint",
                      fieldState.invalid && "newPassword-error",
                    )}
                    disabled={isPending}
                    className="h-11 rounded-lg pr-11 pl-9 text-base md:text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={
                      showPassword ? t("hidePassword") : t("showPassword")
                    }
                    aria-pressed={showPassword}
                    aria-controls="newPassword confirmPassword"
                    className="absolute top-1/2 right-1 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors duration-200 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {showPassword ? (
                      <EyeOffIcon className="size-4" aria-hidden />
                    ) : (
                      <EyeIcon className="size-4" aria-hidden />
                    )}
                  </button>
                </div>
                {fieldState.error?.message ? (
                  <FieldError id="newPassword-error">
                    {tValidation(fieldState.error.message)}
                  </FieldError>
                ) : (
                  <FieldDescription id="newPassword-hint" className="text-xs">
                    {t("passwordRules")}
                  </FieldDescription>
                )}
              </Field>
            )}
          />

          <Controller
            name="confirmPassword"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="confirmPassword">
                  {t("confirmPasswordLabel")}
                </FieldLabel>
                <div className="group/input relative">
                  <LockIcon aria-hidden className={iconClass} />
                  <Input
                    {...field}
                    id="confirmPassword"
                    // Follows the show/hide toggle of the first field.
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder={t("confirmPasswordPlaceholder")}
                    aria-invalid={fieldState.invalid}
                    aria-describedby={
                      fieldState.invalid ? "confirmPassword-error" : undefined
                    }
                    disabled={isPending}
                    className="h-11 rounded-lg pl-9 text-base md:text-sm"
                  />
                </div>
                {fieldState.error?.message && (
                  <FieldError id="confirmPassword-error">
                    {tValidation(fieldState.error.message)}
                  </FieldError>
                )}
              </Field>
            )}
          />

          <Button
            type="submit"
            disabled={isPending}
            aria-busy={isPending}
            className="mt-1 h-11 w-full cursor-pointer rounded-lg text-base font-medium hover:bg-primary/90"
          >
            {isPending ? (
              <>
                <Loader2Icon className="size-4 animate-spin" aria-hidden />
                {t("saving")}
              </>
            ) : (
              t("save")
            )}
          </Button>
        </FieldGroup>
      </form>
    </>
  );
}
