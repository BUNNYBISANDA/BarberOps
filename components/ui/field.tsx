import { LabelHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export const inputClass =
  "h-11 rounded-sm border border-border bg-surface px-3 text-sm text-ink placeholder:text-ink-faint outline-none transition-colors focus:border-charcoal focus:ring-2 focus:ring-gold/30";

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("mb-1.5 block text-sm font-medium text-ink", className)}
      {...props}
    />
  );
}
