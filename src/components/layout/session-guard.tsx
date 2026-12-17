"use client";

import { useEffect } from "react";

import { useMeQuery } from "@/hooks/use-me-query";
import { usePathname, useRouter } from "@/i18n/navigation";
import { ApiError } from "@/lib/api-client";
import { NEXT_PARAM } from "@/lib/session";

/**
 * Sends the user to the login page when the session ends while a protected
 * page is open (the fetch client could not renew it).
 */
export function SessionGuard({ children }: { children: React.ReactNode }) {
  const { error } = useMeQuery();
  const pathname = usePathname();
  const router = useRouter();

  const sessionEnded =
    error instanceof ApiError && (error.status === 401 || error.status === 404);

  useEffect(() => {
    if (!sessionEnded) return;
    router.replace({ pathname: "/login", query: { [NEXT_PARAM]: pathname } });
  }, [sessionEnded, pathname, router]);

  return children;
}
