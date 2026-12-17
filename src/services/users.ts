import { apiFetch } from "@/lib/api-client";
import type { UserResponse } from "@/types/auth";

type GetMeOptions = {
  /**
   * On the server, the incoming Cookie header: the browser's cookies are not
   * sent automatically from there.
   */
  cookie?: string;
  signal?: AbortSignal;
};

/** GET /users/me: the signed-in user, identified by the access_token cookie. */
export function getMe({ cookie, signal }: GetMeOptions = {}) {
  return apiFetch<UserResponse>("/users/me", {
    cache: "no-store",
    signal,
    ...(cookie !== undefined && {
      headers: { Cookie: cookie },
      retryOnUnauthorized: false,
    }),
  });
}
