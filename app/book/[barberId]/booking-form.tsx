"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { getAvailableSlots, type TimeSlot } from "@/lib/actions/availability";
import { createBooking } from "@/lib/actions/bookings";
import { cn } from "@/lib/cn";
import { Label, inputClass } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export function BookingForm({
  barberId,
  serviceId,
}: {
  barberId: string;
  serviceId: string;
}) {
  const router = useRouter();
  const [date, setDate] = useState(todayIsoDate());
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"online" | "at_shop">("at_shop");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function loadSlots(nextDate: string) {
    setDate(nextDate);
    setSelectedSlot(null);
    setError(null);
    startTransition(async () => {
      const result = await getAvailableSlots({ barberId, serviceId, date: nextDate });
      setSlots(result);
    });
  }

  function confirmBooking() {
    if (!selectedSlot) return;
    setError(null);
    startTransition(async () => {
      try {
        const { bookingId } = await createBooking({
          barberId,
          serviceId,
          startsAt: selectedSlot.startsAt,
          paymentMethod,
        });

        if (paymentMethod === "online") {
          const res = await fetch("/api/checkout/create-session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ bookingId }),
          });
          const { url, error: checkoutError } = await res.json();
          if (checkoutError) throw new Error(checkoutError);
          window.location.href = url;
        } else {
          router.push(`/bookings/${bookingId}`);
        }
      } catch (err) {
        setError((err as Error).message);
      }
    });
  }

  return (
    <Card className="flex flex-col gap-6 p-6">
      <div>
        <Label htmlFor="date">Date</Label>
        <input
          id="date"
          type="date"
          value={date}
          min={todayIsoDate()}
          onChange={(e) => loadSlots(e.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <h2 className="mb-2 text-sm font-medium text-ink">Available times</h2>
        {isPending && <p className="text-sm text-ink-muted">Loading…</p>}
        <div className="flex flex-wrap gap-2">
          {slots.map((slot) => {
            const active = selectedSlot?.startsAt === slot.startsAt;
            return (
              <button
                key={slot.startsAt}
                onClick={() => setSelectedSlot(slot)}
                className={cn(
                  "rounded-sm border px-3.5 py-2 text-sm font-medium transition-colors",
                  active
                    ? "border-charcoal bg-charcoal text-white"
                    : "border-border text-ink hover:border-charcoal"
                )}
              >
                {new Date(slot.startsAt).toLocaleTimeString([], {
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </button>
            );
          })}
          {!isPending && !slots.length && (
            <p className="text-sm text-ink-muted">
              No open slots for this date. Try selecting a different date.
            </p>
          )}
        </div>
      </div>

      {selectedSlot && (
        <div>
          <h2 className="mb-2 text-sm font-medium text-ink">Payment</h2>
          <div className="flex gap-4 text-sm text-ink">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                checked={paymentMethod === "at_shop"}
                onChange={() => setPaymentMethod("at_shop")}
                className="accent-charcoal"
              />
              Pay at shop
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                checked={paymentMethod === "online"}
                onChange={() => setPaymentMethod("online")}
                className="accent-charcoal"
              />
              Pay online now
            </label>
          </div>
        </div>
      )}

      {error && <p className="text-sm text-error">{error}</p>}

      <Button onClick={confirmBooking} disabled={!selectedSlot || isPending}>
        Confirm booking
      </Button>
    </Card>
  );
}
