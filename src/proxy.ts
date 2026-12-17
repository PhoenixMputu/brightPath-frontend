import { NextResponse, type NextRequest } from "next/server";
import { hasLocale } from "next-intl";
import createMiddleware from "next-intl/middleware";

import { routing } from "@/i18n/routing";
import { ACCESS_TOKEN_COOKIE, NEXT_PARAM, safeNextPath } from "@/lib/session";
import { getMe } from "@/services/users";

// Locale routing: URLs without a locale prefix redirect to /fr/...
// With localePrefix "always", next-intl never rewrites.
const handleI18nRouting = createMiddleware(routing);

/**
 * Pages for signed-out visitors only: signed-in users are sent home.
 * Every other page is protected.
 */
const GUEST_PATHS = ["/login", "/signup", "/verify-email", "/forgot-password"];

/** How long the proxy waits for the API before letting a guest page through. */
const SESSION_CHECK_TIMEOUT_MS = 3000;

function isGuestPath(path: string) {
  return GUEST_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
}

/**
 * Asks the API whether the access_token cookie is valid. Only a confirmed
 * session counts: a stale or revoked cookie must never redirect, or guest
 * pages and protected pages would send the user back and forth forever.
 */
async function hasValidSession(request: NextRequest) {
  try {
    await getMe({
      cookie: request.headers.get("cookie") ?? "",
      signal: AbortSignal.timeout(SESSION_CHECK_TIMEOUT_MS),
    });
    return true;
  } catch {
    return false;
  }
}

export default async function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;
  const [, locale, ...segments] = pathname.split("/");

  // Without a locale, next-intl redirects first; the next request lands here
  // again with one.
  if (hasLocale(routing.locales, locale)) {
    const path = `/${segments.join("/")}`;
    const hasAccessCookie = request.cookies.has(ACCESS_TOKEN_COOKIE);

    if (isGuestPath(path)) {
      // Signed in already: go where the login page would have sent them.
      if (hasAccessCookie && (await hasValidSession(request))) {
        const target = safeNextPath(searchParams.get(NEXT_PARAM));
        // "/fr", not "/fr/": avoids an extra trailing-slash redirect.
        const href = target === "/" ? `/${locale}` : `/${locale}${target}`;
        return NextResponse.redirect(new URL(href, request.url));
      }
    } else if (!hasAccessCookie) {
      // A quick check on the cookie only: the protected layout asks the API
      // whether the session is really valid. Without the cookie the session
      // may still be renewable (the refresh_token cookie is not visible
      // here), so the guest guard tries that first and comes back to `next`.
      const loginUrl = new URL(`/${locale}/login`, request.url);
      loginUrl.searchParams.set(NEXT_PARAM, `${path}${search}`);
      return NextResponse.redirect(loginUrl);
    }
  }

  return handleI18nRouting(request);
}

export const config = {
  // Skip API routes, Next internals and every file with an extension
  // (sw.js, manifest.webmanifest, icons, fonts...) so PWA assets are never touched.
  matcher: ["/((?!api|trpc|_next|_vercel|.*\\..*).*)"],
};
