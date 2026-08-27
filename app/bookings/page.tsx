import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/guards";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/ui/badge";

export default async function MyBookingsPage() {
  const session = await requireUser();

  const bookings = await prisma.booking.findMany({
    where: { customerId: session.userId },
    orderBy: { scheduledAt: "desc" },
    select: {
      id: true,
      status: true,
      scheduledAt: true,
      service: { select: { name: true } },
      barber: { select: { user: { select: { fullName: true } } } },
      payment: { select: { status: true } },
    },
  });

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-2xl font-semibold text-ink">My bookings</h1>
      <p className="mt-1 mb-8 text-sm text-ink-muted">
        {bookings.length} booking{bookings.length === 1 ? "" : "s"}
      </p>
      <ul className="flex flex-col gap-2.5">
        {bookings.map((booking) => (
          <li key={booking.id}>
            <Link
              href={`/bookings/${booking.id}`}
              className="block rounded-lg border border-border bg-surface px-4 py-3.5 transition-colors hover:border-charcoal"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium text-ink">
                  {booking.service.name} with {booking.barber.user.fullName}
                </span>
                <BookingStatusBadge status={booking.status} />
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-sm text-ink-muted">
                {booking.scheduledAt.toLocaleString()}
                <span className="text-border">·</span>
                <PaymentStatusBadge status={booking.payment?.status ?? "unpaid"} />
              </div>
            </Link>
          </li>
        ))}
        {!bookings.length && (
          <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-ink-muted">
            No bookings yet.{" "}
            <Link href="/book" className="font-medium text-ink underline underline-offset-2">
              Book one
            </Link>
            .
          </p>
        )}
      </ul>
    </main>
  );
}
