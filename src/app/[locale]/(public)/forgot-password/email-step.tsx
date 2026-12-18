"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRightIcon, Loader2Icon, MailIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { AuthHeading } from "@/components/layout/auth-heading";
import { FormAlert } from "@/components/shared/form-alert";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useForgotPasswordMutation } from "@/hooks/use-forgot-password-mutation";
import { Link } from "@/i18n/navigation";
import { ApiError } from "@/lib/api-client";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/schemas/auth";
import { RESET_PASSWORD_ERROR_CODES } from "@/types/auth";

type BannerKey = "errorTooManyRequests" | "errorNetwork" | "errorGeneric";

function bannerKey(error: unknown): BannerKey {
  if (error instanceof ApiError) {
    return error.code === RESET_PASSWORD_ERROR_CODES.tooManyRequests ||
      error.status === 429
      ? "errorTooManyRequests"
      : "errorGeneric";
  }
  // fetch() rejects with a TypeError when the server can't be reached.
  return error instanceof TypeError ? "errorNetwork" : "errorGeneric";
}

type EmailStepProps = {
  defaultEmail?: string;
  onCodeSent: (email: string) => void;
};

/** Step 1: the account's email. The API answers the same whether it exists or not. */
export function EmailStep({ defaultEmail = "", onCodeSent }: EmailStepProps) {
  const t = useTranslations("auth.forgotPassword");
  const tValidation = useTranslations("validation");
  const mutation = useForgotPasswordMutation();
  const [banner, setBanner] = useState<BannerKey | null>(null);

  const form = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: defaultEmail },
    mode: "onTouched",
  });

  function onSubmit(values: ForgotPasswordInput) {
    setBanner(null);
    mutation.mutate(values, {
      onSuccess: () => onCodeSent(values.email),
      onError: (error) => setBanner(bannerKey(error)),
    });
  }

  const isPending = mutation.isPending;

  return (
    <>
      <AuthHeading title={t("title")} subtitle={t("subtitle")} />

      <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <FieldGroup className="gap-5">
          {banner && <FormAlert>{t(banner)}</FormAlert>}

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
                    autoFocus
                    spellCheck={false}
                    placeholder={t("emailPlaceholder")}
                    aria-invalid={fieldState.invalid}
                    aria-describedby={
                      fieldState.invalid ? "email-error" : undefined
                    }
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

          <Button
            type="submit"
            disabled={isPending}
            aria-busy={isPending}
            className="group/submit mt-1 h-11 w-full cursor-pointer rounded-lg text-base font-medium hover:bg-primary/90"
          >
            {isPending ? (
              <>
                <Loader2Icon className="size-4 animate-spin" aria-hidden />
                {t("sending")}
              </>
            ) : (
              <>
                {t("sendCode")}
                <ArrowRightIcon
                  aria-hidden
                  className="size-4 transition-transform duration-200 group-hover/submit:translate-x-0.5"
                />
              </>
            )}
          </Button>
        </FieldGroup>
      </form>

      <p className="mt-8 border-t border-border pt-6 text-center text-sm text-pretty text-muted-foreground">
        {t("remembered")}{" "}
        <Link
          href="/login"
          className="rounded-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {t("signIn")}
        </Link>
      </p>
    </>
  );
}
