/** Cookie set by the API when a session opens (path /, httpOnly, 15 minutes). */
export const ACCESS_TOKEN_COOKIE = "access_token";

/** Query parameter carrying the page to return to after signing in. */
export const NEXT_PARAM = "next";

/** Query parameter telling the login page why the user was sent there. */
export const REASON_PARAM = "reason";

/** The account signed in on another device (one session per user). */
export const SESSION_REVOKED_REASON = "session-revoked";

/**
 * Returns `value` only if it is a path inside this app (no locale prefix,
 * e.g. "/classes?tab=2"), so a crafted ?next= can never send users to
 * another site. Anything else falls back to the home page.
 */
export function safeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  // Backslashes are read as slashes by browsers: "/\evil.com" is off-site.
  if (value.includes("\\")) return "/";
  return value;
}
