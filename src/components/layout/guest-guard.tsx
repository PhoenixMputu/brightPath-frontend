"use client";

import { useEffect } from "react";

import { useRefreshSessionMutation } from "@/hooks/use-refresh-session-mutation";
import { useRouter } from "@/i18n/navigation";
import {
  NEXT_PARAM,
  REASON_PARAM,
  safeNextPath,
  SESSION_REVOKED_REASON,
} from "@/lib/session";

/**
 * Keeps signed-in users off the guest pages (login, signup...).
 *
 * proxy.ts already sends them home when their access cookie is valid. That
 * cookie lasts 15 minutes while the session lasts 7 days, and the proxy
 * cannot see the refresh cookie: so once here, try to renew the session.
 * If it works the user is signed in, and goes home (or back to ?next=).
 *
 * Renders nothing of its own, so guest pages keep their static HTML. The
 * login page shows a loader itself when it gets ?next=; both share this
 * single refresh request.
 */
export function GuestGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { mutateAsync: refreshSession } = useRefreshSessionMutation();

  useEffect(() => {
    // Read here, not with useSearchParams: that would turn every guest page
    // into a client-only render.
    const params = new URLSearchParams(window.location.search);
    // Signed out because the account signed in elsewhere: the refresh token
    // is refused, no need to ask.
    if (params.get(REASON_PARAM) === SESSION_REVOKED_REASON) return;
    let active = true;
    // In development React runs this twice; both share one refresh request.
    refreshSession()
      .catch(() => false)
      .then((renewed) => {
        if (!active || !renewed) return;
        router.replace(safeNextPath(params.get(NEXT_PARAM)));
      });
    return () => {
      active = false;
    };
    // Once per visit to the guest pages: this layout stays mounted while the
    // user moves between them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return children;
}
