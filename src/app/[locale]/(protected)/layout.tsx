import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from "@tanstack/react-query";
import { cookies } from "next/headers";
import { setRequestLocale } from "next-intl/server";

import { AppShell } from "@/components/layout/app-shell";
import { SessionGuard } from "@/components/layout/session-guard";
import { redirect } from "@/i18n/navigation";
import { ApiError } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";
import {
  NEXT_PARAM,
  REASON_PARAM,
  SESSION_REVOKED_REASON,
} from "@/lib/session";
import { getMe } from "@/services/users";
import { ME_ERROR_CODES, type User } from "@/types/auth";

/** Asks the API who is signed in, with the browser's cookies. */
async function loadUser(): Promise<
  User | "unauthenticated" | "revoked" | "gone"
> {
  const cookieStore = await cookies();
  try {
    return (await getMe({ cookie: cookieStore.toString() })).data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      // One session per user: the account signed in on another device.
      return error.code === ME_ERROR_CODES.sessionRevoked
        ? "revoked"
        : "unauthenticated";
    }
    if (error instanceof ApiError && error.status === 404) return "gone";
    // API down or failing: show the error page rather than a login form.
    throw error;
  }
}

/**
 * Server-side barrier for every page under (protected): proxy.ts only checks
 * that the cookie exists, this checks that the session is valid.
 */
export default async function ProtectedLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await loadUser();
  if (user === "unauthenticated") {
    // The login page tries to renew the session before showing the form.
    redirect({ href: { pathname: "/login", query: { [NEXT_PARAM]: "/" } }, locale });
  }
  if (user === "revoked") {
    // Renewing would fail too: the login page explains why instead.
    redirect({
      href: {
        pathname: "/login",
        query: { [NEXT_PARAM]: "/", [REASON_PARAM]: SESSION_REVOKED_REASON },
      },
      locale,
    });
  }
  if (user === "gone") {
    // The account no longer exists: renewing would loop, just sign in.
    redirect({ href: "/login", locale });
  }

  // Seed the client cache so pages read the user without a second request.
  const queryClient = new QueryClient();
  queryClient.setQueryData(queryKeys.auth.me(), user);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <SessionGuard>
        <AppShell>{children}</AppShell>
      </SessionGuard>
    </HydrationBoundary>
  );
}
