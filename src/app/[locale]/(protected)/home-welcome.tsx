"use client";

import { useTranslations } from "next-intl";

import { useMeQuery } from "@/hooks/use-me-query";

/** Greets the signed-in user, read from GET /users/me. */
export function HomeWelcome() {
  const t = useTranslations("home");
  const { data: user } = useMeQuery();
  if (!user) return null;

  return (
    <section>
      <span
        aria-hidden
        className="mb-4 block size-2.5 rounded-full bg-brand-yellow"
      />
      <h1 className="text-3xl font-semibold tracking-tight text-balance">
        {t("greeting", { name: user.firstName })}
      </h1>
      <p className="mt-2 text-base text-pretty text-muted-foreground">
        {t.rich("signedInAs", {
          email: user.email,
          strong: (chunks) => (
            <strong className="font-medium break-all text-foreground">
              {chunks}
            </strong>
          ),
        })}
      </p>
    </section>
  );
}
