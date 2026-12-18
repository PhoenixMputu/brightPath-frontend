"use client";

import { useState } from "react";

import { CodeStep } from "./code-step";
import { EmailStep } from "./email-step";
import { PasswordStep } from "./password-step";

type Step =
  | { name: "email"; email?: string }
  | { name: "code"; email: string; codeSentAt: number }
  | { name: "password"; email: string };

/**
 * Password reset in three steps, all on /forgot-password:
 * email → 6-digit code → new password. The email stays in memory only.
 */
export function ForgotPasswordFlow() {
  const [step, setStep] = useState<Step>({ name: "email" });

  switch (step.name) {
    case "email":
      return (
        <EmailStep
          defaultEmail={step.email}
          onCodeSent={(email) =>
            setStep({ name: "code", email, codeSentAt: Date.now() })
          }
        />
      );
    case "code":
      return (
        <CodeStep
          // Remount on a new code so the form and its countdowns reset.
          key={step.codeSentAt}
          email={step.email}
          codeSentAt={step.codeSentAt}
          onCodeResent={() => setStep({ ...step, codeSentAt: Date.now() })}
          onVerified={() => setStep({ name: "password", email: step.email })}
          onBack={() => setStep({ name: "email", email: step.email })}
        />
      );
    case "password":
      return (
        <PasswordStep
          onRestart={() => setStep({ name: "email", email: step.email })}
        />
      );
  }
}
