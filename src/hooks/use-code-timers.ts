"use client";

import { useEffect, useState } from "react";

/** An emailed code is valid for 10 minutes (verify-email and verify-login). */
export const CODE_VALIDITY_SECONDS = 10 * 60;
/** The API sends at most one code per minute. */
export const RESEND_COOLDOWN_SECONDS = 60;
/** Below this, the validity countdown turns to the warning color. */
export const EXPIRY_WARNING_SECONDS = 60;

/** Seconds left on a code's validity and on the resend cooldown. */
export function useCodeTimers(codeSentAt: number) {
  const [now, setNow] = useState(() => Date.now());
  // Clamped so a code sent after the last tick never shows more than the max.
  const elapsed = Math.max(0, (now - codeSentAt) / 1000);
  const validFor = Math.max(0, Math.ceil(CODE_VALIDITY_SECONDS - elapsed));
  const resendIn = Math.max(0, Math.ceil(RESEND_COOLDOWN_SECONDS - elapsed));
  const ticking = validFor > 0;

  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [ticking, codeSentAt]);

  return { validFor, resendIn };
}
