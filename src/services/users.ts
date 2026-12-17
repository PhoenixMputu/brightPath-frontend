import { apiFetch } from "@/lib/api-client";
import type { UserResponse } from "@/types/auth";

/**
 * GET /users/me: the signed-in user, identified by the access_token cookie.
 * On the server, pass the incoming Cookie header: the browser's cookies are
 * not sent automatically from there.
 */
export function getMe(init: { cookie?: string } = {}) {
  return apiFetch<UserResponse>("/users/me", {
    cache: "no-store",
    ...(init.cookie !== undefined && {
      headers: { Cookie: init.cookie },
      retryOnUnauthorized: false,
    }),
  });
}
