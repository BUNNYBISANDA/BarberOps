"use client";

import { useEffect, useState } from "react";
import { getBookingQueueStatus } from "@/lib/actions/bookings";
import type { BookingStatus, PaymentStatus } from "@/lib/types/database";
import { Card } from "@/components/ui/card";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/ui/badge";

export interface QueueStatusInitial {
  id: string;
  status: BookingStatus;
  queuePosition: number | null;
  paymentStatus: PaymentStatus;
}

const POLL_INTERVAL_MS = 4000;

// Polls this booking's status/queue position/payment status so they update
// with no page refresh (was a Supabase Realtime subscription).
export function QueueStatus({ initial }: { initial: QueueStatusInitial }) {
  const [status, setStatus] = useState(initial.status);
  const [queuePosition, setQueuePosition] = useState(initial.queuePosition);
  const [paymentStatus, setPaymentStatus] = useState(initial.paymentStatus);

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      try {
        const result = await getBookingQueueStatus(initial.id);
        if (cancelled) return;
        setStatus(result.status);
        setQueuePosition(result.queuePosition);
        setPaymentStatus(result.paymentStatus);
      } catch {
        // Transient errors just get retried on the next tick.
      }
    }

    const interval = setInterval(poll, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [initial.id]);

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <BookingStatusBadge status={status} />
        <PaymentStatusBadge status={paymentStatus} />
      </div>
      {status === "waiting" && queuePosition !== null && (
        <p className="mt-3 text-sm text-ink-muted">
          Position in line:{" "}
          <span className="font-display font-semibold text-ink">{queuePosition}</span>
        </p>
      )}
    </Card>
  );
}
