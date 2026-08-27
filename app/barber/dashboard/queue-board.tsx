"use client";

import { useEffect, useState, useTransition } from "react";
import {
  updateBookingStatus,
  getBarberQueue,
} from "@/lib/actions/bookings";
import { markPaidAtShop } from "@/lib/actions/payments";
import type { BookingStatus } from "@/lib/types/database";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/ui/badge";

type BoardBooking = Awaited<ReturnType<typeof getBarberQueue>>[number];

const NEXT_ACTION: Partial<Record<BookingStatus, { next: BookingStatus; label: string }>> = {
  waiting: { next: "in_progress", label: "Start" },
  in_progress: { next: "completed", label: "Complete" },
};

const POLL_INTERVAL_MS = 4000;

export function QueueBoard({
  barberId,
  initialBookings,
}: {
  barberId: string;
  initialBookings: BoardBooking[];
}) {
  const [bookings, setBookings] = useState(initialBookings);
  const [isPending, startTransition] = useTransition();

  // Polls today's queue for this barber (was a Supabase Realtime
  // subscription on the bookings/payments tables).
  useEffect(() => {
    let cancelled = false;

    async function poll() {
      try {
        const result = await getBarberQueue(barberId);
        if (!cancelled) setBookings(result);
      } catch {
        // Transient errors just get retried on the next tick.
      }
    }

    const interval = setInterval(poll, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [barberId]);

  function transition(bookingId: string, nextStatus: BookingStatus) {
    startTransition(async () => {
      await updateBookingStatus({ bookingId, nextStatus });
    });
  }

  function markPaid(paymentId: string) {
    startTransition(async () => {
      await markPaidAtShop(paymentId);
    });
  }

  const sorted = [...bookings].sort(
    (a, b) => (a.queuePosition ?? 999) - (b.queuePosition ?? 999)
  );

  return (
    <ul className="flex flex-col gap-2.5">
      {sorted.map((booking) => {
        const { customer, service, payment } = booking;
        const action = NEXT_ACTION[booking.status];

        return (
          <Card key={booking.id} className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="font-display flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-muted text-sm font-semibold text-ink">
                  {customer.fullName.charAt(0).toUpperCase()}
                </span>
                <div>
                  <span className="font-medium text-ink">{customer.fullName}</span>{" "}
                  <span className="text-sm text-ink-muted">— {service.name}</span>
                </div>
              </div>
              {booking.queuePosition !== null && (
                <span className="font-display text-sm font-semibold text-ink-muted">
                  #{booking.queuePosition}
                </span>
              )}
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span className="text-sm text-ink-muted">
                {new Date(booking.scheduledAt).toLocaleTimeString([], {
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </span>
              <BookingStatusBadge status={booking.status} />
              {payment && <PaymentStatusBadge status={payment.status} />}
              {payment?.status !== "paid" && payment?.method && (
                <span className="text-xs text-ink-faint">({payment.method.replace("_", " ")})</span>
              )}
            </div>
            <div className="mt-3 flex gap-2">
              {action && (
                <Button
                  size="sm"
                  variant="primary"
                  disabled={isPending}
                  onClick={() => transition(booking.id, action.next)}
                >
                  {action.label}
                </Button>
              )}
              {booking.status === "waiting" && (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={isPending}
                  onClick={() => transition(booking.id, "no_show")}
                >
                  No-show
                </Button>
              )}
              {payment?.method === "at_shop" && payment.status === "unpaid" && (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={isPending}
                  onClick={() => markPaid(payment.id)}
                >
                  Mark paid
                </Button>
              )}
            </div>
          </Card>
        );
      })}
      {!sorted.length && (
        <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-ink-muted">
          No bookings today.
        </p>
      )}
    </ul>
  );
}
