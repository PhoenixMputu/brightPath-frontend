"use client";

import { Loader2Icon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { AuthHeading } from "@/components/layout/auth-heading";
import { FormAlert } from "@/components/shared/form-alert";
import { useRefreshSessionMutation } from "@/hooks/use-refresh-session-mutation";
import { Link, useRouter } from "@/i18n/navigation";
import type { LoginInput } from "@/schemas/auth";
import {
  NEXT_PARAM,
  REASON_PARAM,
  safeNextPath,
  SESSION_REVOKED_REASON,
} from "@/lib/session";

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
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get(NEXT_PARAM);
  const redirectTo = safeNextPath(nextParam);
  // One session per user: signed out because the account signed in on
  // another device. Renewing cannot work, so explain and ask to sign in.
  const revoked = searchParams.get(REASON_PARAM) === SESSION_REVOKED_REASON;
  const [step, setStep] = useState<Step>({ name: "credentials" });

  // Sent here by a protected page (?next=): the session may only need
  // renewing (the access cookie lasts 15 minutes, the session 7 days).
  // Try that silently before asking for the password.
  const shouldResume = nextParam !== null && !revoked;
  const [resuming, setResuming] = useState(shouldResume);
  const { mutateAsync: refreshSession } = useRefreshSessionMutation();

  useEffect(() => {
    if (!shouldResume) return;
    let active = true;
    // In development React runs this twice; both share one refresh request.
    refreshSession()
      .catch(() => false)
      .then((renewed) => {
        if (!active) return;
        if (renewed) router.replace(redirectTo);
        else setResuming(false);
      });
    return () => {
      active = false;
    };
  }, [shouldResume, redirectTo, refreshSession, router]);

  if (resuming) {
    return (
      <div
        role="status"
        className="flex min-h-96 flex-col items-center justify-center gap-3 text-sm text-muted-foreground"
      >
        <Loader2Icon className="size-5 animate-spin" aria-hidden />
        {t("resumingSession")}
      </div>
    );
  }

  if (step.name === "code") {
    return (
      <LoginCodeForm
        // Remount on a new code so the form and its countdowns reset.
        key={step.codeSentAt}
        credentials={step.credentials}
        codeSentAt={step.codeSentAt}
        alreadySent={step.alreadySent}
        redirectTo={redirectTo}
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

      {revoked && (
        <div className="mb-5">
          <FormAlert variant="info">{t("sessionRevoked")}</FormAlert>
        </div>
      )}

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
