"use client";

import { useMeQuery } from "@/hooks/use-me-query";

/** Initials and name of the signed-in user. */
export function UserBadge() {
  const { data: user } = useMeQuery();
  if (!user) return null;

  const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`;

  return (
    <div className="flex items-center gap-2">
      <span
        aria-hidden
        className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground uppercase"
      >
        {initials}
      </span>
      <span className="hidden max-w-40 truncate text-sm font-medium md:block">
        {user.firstName} {user.lastName}
      </span>
      <span className="sr-only md:hidden">
        {user.firstName} {user.lastName}
      </span>
    </div>
  );
}
