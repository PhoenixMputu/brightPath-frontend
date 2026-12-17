import { NextResponse, type NextRequest } from "next/server";
import { hasLocale } from "next-intl";
import createMiddleware from "next-intl/middleware";

import { routing } from "@/i18n/routing";
import { ACCESS_TOKEN_COOKIE, NEXT_PARAM } from "@/lib/session";

// Locale routing: URLs without a locale prefix redirect to /fr/...
// With localePrefix "always", next-intl never rewrites.
const handleI18nRouting = createMiddleware(routing);

/** Pages reachable without a session. Every other page is protected. */
const PUBLIC_PATHS = ["/login", "/signup", "/verify-email", "/forgot-password"];

function isPublicPath(path: string) {
  return PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
}

export default function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const [, locale, ...segments] = pathname.split("/");

  // Without a locale, next-intl redirects first; the next request lands here
  // again with one.
  if (hasLocale(routing.locales, locale)) {
    const path = `/${segments.join("/")}`;

    // A quick check on the cookie only: the protected layout asks the API
    // whether the session is really valid. Without the cookie the session
    // may still be renewable (the refresh_token cookie is not visible here),
    // so the login page tries that first and comes back to `next`.
    if (!isPublicPath(path) && !request.cookies.has(ACCESS_TOKEN_COOKIE)) {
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
