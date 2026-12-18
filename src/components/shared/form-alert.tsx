import { CircleAlertIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type FormAlertProps = {
  children: React.ReactNode;
  /** "error" is announced at once; "info" politely. */
  variant?: "error" | "info";
};

/** Banner at the top of a form, for errors that belong to no single field. */
export function FormAlert({ children, variant = "error" }: FormAlertProps) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-lg border px-4 py-3 text-sm motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1 motion-safe:duration-300",
        variant === "error"
          ? "border-destructive/30 bg-destructive/8 text-destructive"
          : "border-border bg-muted text-muted-foreground",
      )}
    >
      <CircleAlertIcon className="mt-px size-4 shrink-0" aria-hidden />
      <p>{children}</p>
    </div>
  );
}
