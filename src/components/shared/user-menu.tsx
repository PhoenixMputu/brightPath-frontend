"use client";

import { Loader2Icon, LogOutIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLogoutMutation } from "@/hooks/use-logout-mutation";
import { useMeQuery } from "@/hooks/use-me-query";
import { getPathname } from "@/i18n/navigation";

/** Avatar of the signed-in user, opening a menu with the sign-out action. */
export function UserMenu() {
  const t = useTranslations("userMenu");
  const locale = useLocale();
  const { data: user } = useMeQuery();
  const { mutate: logout, isPending } = useLogoutMutation();

  if (!user) return null;

  const fullName = `${user.firstName} ${user.lastName}`;
  const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`;

  function signOut() {
    logout(undefined, {
      onSuccess: () => {
        // A full page load rather than router.replace: it drops the query
        // cache and the router cache, so no page of this session lingers.
        window.location.replace(getPathname({ href: "/login", locale }));
      },
      onError: () => toast.error(t("signOutError")),
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("open", { name: fullName })}
        className="flex items-center gap-2 rounded-full p-0.5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 md:rounded-lg md:pr-2.5"
      >
        <span
          aria-hidden
          className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground uppercase"
        >
          {initials}
        </span>
        <span
          aria-hidden
          className="hidden max-w-40 truncate text-sm font-medium md:block"
        >
          {fullName}
        </span>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2 py-1.5">
            <span className="block truncate text-sm font-medium text-foreground">
              {fullName}
            </span>
            <span className="block truncate text-xs font-normal">
              {user.email}
            </span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          // Stay open while the request runs, so the spinner is seen.
          closeOnClick={false}
          disabled={isPending}
          onClick={signOut}
          className="px-2 py-1.5"
        >
          {isPending ? (
            <Loader2Icon className="animate-spin" aria-hidden />
          ) : (
            <LogOutIcon aria-hidden />
          )}
          {isPending ? t("signingOut") : t("signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
