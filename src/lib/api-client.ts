import { ME_ERROR_CODES } from "@/types/auth";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }

  /** Machine-readable error code sent by the API (e.g. EMAIL_ALREADY_IN_USE). */
  get code(): string | undefined {
    const body = this.body;
    if (typeof body === "object" && body !== null && "code" in body) {
      return typeof body.code === "string" ? body.code : undefined;
    }
    return undefined;
  }
}

let pendingRefresh: Promise<boolean> | null = null;

/**
 * POST /auth/refresh: swaps the refresh_token cookie for a new pair of
 * cookies. The refresh token is single-use and reusing one revokes the whole
 * session, so concurrent callers share one request. Resolves to false when
 * the user has to sign in again.
 */
export function refreshSession(): Promise<boolean> {
  pendingRefresh ??= fetch(`${API_URL}/auth/refresh`, {
    method: "POST",
    credentials: "include",
    headers: { Accept: "application/json" },
  })
    .then((response) => response.ok)
    .catch(() => false)
    .finally(() => {
      pendingRefresh = null;
    });
  return pendingRefresh;
}

/** The `code` of an error response, read from a copy so the body stays unread. */
async function errorCode(response: Response): Promise<string | undefined> {
  try {
    const body: unknown = await response.clone().json();
    if (typeof body === "object" && body !== null && "code" in body) {
      return typeof body.code === "string" ? body.code : undefined;
    }
  } catch {
    // Not JSON: no code.
  }
  return undefined;
}

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  /**
   * On a 401, renew the session once and replay the request. Default: true
   * in the browser, except for /auth/* endpoints. Off on the server, which
   * never sees the refresh_token cookie.
   */
  retryOnUnauthorized?: boolean;
};

/**
 * Small fetch client for the BrightPath API. Sends cookies, encodes JSON
 * bodies and throws an ApiError when the response is not ok.
 */
export async function apiFetch<T>(
  path: string,
  { body, headers, retryOnUnauthorized, ...init }: RequestOptions = {},
): Promise<T> {
  const send = () =>
    fetch(`${API_URL}${path}`, {
      ...init,
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

  let response = await send();

  const canRetry =
    retryOnUnauthorized ??
    (typeof window !== "undefined" && !path.startsWith("/auth/"));
  // The access_token cookie lives 15 minutes: once it is gone the API answers
  // 401 (UNAUTHENTICATED or ACCESS_TOKEN_EXPIRED) while the session is still
  // valid. Renew it and try once more. Not after SESSION_REVOKED: the
  // account signed in elsewhere and the refresh token is refused too.
  if (
    response.status === 401 &&
    canRetry &&
    (await errorCode(response)) !== ME_ERROR_CODES.sessionRevoked &&
    (await refreshSession())
  ) {
    response = await send();
  }

  const isJson = response.headers
    .get("content-type")
    ?.includes("application/json");
  const data: unknown = isJson ? await response.json() : undefined;

  if (!response.ok) {
    throw new ApiError(
      response.status,
      `Request to ${path} failed with status ${response.status}`,
      data,
    );
  }

  return data as T;
}
