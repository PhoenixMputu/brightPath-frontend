import { GuestGuard } from "@/components/layout/guest-guard";

/** Pages for signed-out visitors only (see GUEST_PATHS in proxy.ts). */
export default function PublicLayout({ children }: LayoutProps<"/[locale]">) {
  return <GuestGuard>{children}</GuestGuard>;
}
