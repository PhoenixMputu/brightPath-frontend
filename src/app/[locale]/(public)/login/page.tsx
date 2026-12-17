import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";

import { AuthShell } from "@/components/layout/auth-shell";

import { LoginFlow } from "./login-flow";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/login">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth.login" });
  return { title: t("metaTitle"), description: t("metaDescription") };
}

export default async function LoginPage({
  params,
}: PageProps<"/[locale]/login">) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <AuthShell>
      {/* LoginFlow reads ?next=: the rest of the page stays static. */}
      <Suspense fallback={<div className="min-h-96" aria-hidden />}>
        <LoginFlow />
      </Suspense>
    </AuthShell>
  );
}
