"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { AuthHeading } from "@/components/layout/auth-heading";
import { Link } from "@/i18n/navigation";
import type { LoginInput } from "@/schemas/auth";

import { LoginCodeForm } from "./login-code-form";
import { LoginForm } from "./login-form";

type Step =
  | { name: "credentials"; email?: string }
  | {
      name: "code";
      // Kept in memory only (never stored): resending a code signs in again.
      credentials: LoginInput;
      codeSentAt: number;
      alreadySent: boolean;
    };

/** Two-step sign-in: password check, then the code emailed by the API. */
export function LoginFlow() {
  const t = useTranslations("auth.login");
  const [step, setStep] = useState<Step>({ name: "credentials" });

  if (step.name === "code") {
    return (
      <LoginCodeForm
        // Remount on a new code so the form and its countdowns reset.
        key={step.codeSentAt}
        credentials={step.credentials}
        codeSentAt={step.codeSentAt}
        alreadySent={step.alreadySent}
        onCodeResent={() =>
          setStep({ ...step, codeSentAt: Date.now(), alreadySent: false })
        }
        onBack={() =>
          setStep({ name: "credentials", email: step.credentials.email })
        }
      />
    );
  }

  return (
    <>
      <AuthHeading title={t("title")} subtitle={t("subtitle")} />

      <LoginForm
        defaultEmail={step.email}
        onCodeSent={(credentials, alreadySent) =>
          setStep({
            name: "code",
            credentials,
            codeSentAt: Date.now(),
            alreadySent,
          })
        }
      />

      <p className="mt-8 border-t border-border pt-6 text-center text-sm text-pretty text-muted-foreground">
        {t("noAccount")}{" "}
        <Link
          href="/signup"
          className="rounded-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {t("createAccount")}
        </Link>
      </p>
    </>
  );
}
