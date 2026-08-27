import { cn } from "@/lib/cn";
import type { BookingStatus, PaymentStatus } from "@/lib/types/database";

type Tone = "neutral" | "success" | "warning" | "error" | "gold";

const toneClasses: Record<Tone, string> = {
  neutral: "bg-surface-muted text-ink-muted",
  success: "bg-success-bg text-success",
  warning: "bg-warning-bg text-warning",
  error: "bg-error-bg text-error",
  gold: "bg-gold-soft text-charcoal",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
        toneClasses[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  waiting: "Waiting",
  in_progress: "In chair",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No-show",
};

const BOOKING_STATUS_TONE: Record<BookingStatus, Tone> = {
  waiting: "warning",
  in_progress: "success",
  completed: "neutral",
  cancelled: "error",
  no_show: "error",
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return <Badge tone={BOOKING_STATUS_TONE[status]}>{BOOKING_STATUS_LABEL[status]}</Badge>;
}

const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  unpaid: "Unpaid",
  paid: "Paid",
  refunded: "Refunded",
};

const PAYMENT_STATUS_TONE: Record<PaymentStatus, Tone> = {
  unpaid: "warning",
  paid: "success",
  refunded: "neutral",
};

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <Badge tone={PAYMENT_STATUS_TONE[status]}>{PAYMENT_STATUS_LABEL[status]}</Badge>;
}
