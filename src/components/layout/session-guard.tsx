"use client";

import { useEffect } from "react";

import { useMeQuery } from "@/hooks/use-me-query";
import { usePathname, useRouter } from "@/i18n/navigation";
import { ApiError } from "@/lib/api-client";
import {
  NEXT_PARAM,
  REASON_PARAM,
  SESSION_REVOKED_REASON,
} from "@/lib/session";
import { ME_ERROR_CODES } from "@/types/auth";

/**
 * Sends the user to the login page when the session ends while a protected
 * page is open: it could not be renewed, or the account signed in on another
 * device (one session per user), which the login page then explains.
 */
export function SessionGuard({ children }: { children: React.ReactNode }) {
  const { error } = useMeQuery();
  const pathname = usePathname();
  const router = useRouter();

  const sessionEnded =
    error instanceof ApiError && (error.status === 401 || error.status === 404);
  const revoked =
    error instanceof ApiError && error.code === ME_ERROR_CODES.sessionRevoked;

  useEffect(() => {
    if (!sessionEnded) return;
    router.replace({
      pathname: "/login",
      query: {
        [NEXT_PARAM]: pathname,
        ...(revoked && { [REASON_PARAM]: SESSION_REVOKED_REASON }),
      },
    });
  }, [sessionEnded, revoked, pathname, router]);

  return children;
}
