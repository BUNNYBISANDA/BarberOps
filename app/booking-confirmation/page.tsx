import Link from "next/link";
import { Card } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";

export default async function BookingConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ booking_id?: string }>;
}) {
  const { booking_id } = await searchParams;

  return (
    <main className="mx-auto flex min-h-[calc(100vh-57px)] max-w-lg items-center px-4 py-16">
      <Card className="w-full p-8 text-center">
        <span className="font-display mx-auto flex size-12 items-center justify-center rounded-full bg-success-bg text-2xl text-success">
          ✓
        </span>
        <h1 className="font-display mt-4 text-2xl font-semibold text-ink">Payment received</h1>
        <p className="mt-3 text-sm text-ink-muted">
          Your barber has been notified. This page reflects the Stripe redirect
          only — the booking&apos;s actual paid status is set by our webhook, so
          it may take a moment to appear.
        </p>
        {booking_id && (
          <Link href={`/bookings/${booking_id}`} className={`${buttonClass()} mt-6`}>
            View your booking
          </Link>
        )}
      </Card>
    </main>
  );
}
