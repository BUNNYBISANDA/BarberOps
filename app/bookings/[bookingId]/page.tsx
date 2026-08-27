import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/guards";
import { cancelBooking } from "@/lib/actions/bookings";
import { QueueStatus } from "@/components/queue-status";
import { PayOnlineButton } from "./pay-online-button";
import { Button } from "@/components/ui/button";

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  const session = await requireUser();

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: {
      id: true,
      status: true,
      queuePosition: true,
      scheduledAt: true,
      customerId: true,
      service: { select: { name: true } },
      barber: { select: { user: { select: { fullName: true } } } },
      payment: { select: { id: true, status: true, method: true } },
    },
  });

  if (!booking || booking.customerId !== session.userId) notFound();

  const canCancel = booking.status === "waiting";
  const canPayOnline =
    booking.payment && booking.payment.method === "online" && booking.payment.status === "unpaid";

  async function cancel() {
    "use server";
    await cancelBooking(bookingId);
  }

  return (
    <main className="mx-auto max-w-lg px-4 py-10 sm:px-6">
      <h1 className="font-display text-2xl font-semibold text-ink">
        {booking.service.name} with {booking.barber.user.fullName}
      </h1>
      <p className="mt-1 mb-6 text-sm text-ink-muted">
        {booking.scheduledAt.toLocaleString()}
      </p>

      <QueueStatus
        initial={{
          id: booking.id,
          status: booking.status,
          queuePosition: booking.queuePosition,
          paymentStatus: booking.payment?.status ?? "unpaid",
        }}
      />

      <div className="mt-6 flex gap-3">
        {canPayOnline && <PayOnlineButton bookingId={booking.id} />}
        {canCancel && (
          <form action={cancel}>
            <Button type="submit" variant="ghost" size="sm">
              Cancel booking
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}
