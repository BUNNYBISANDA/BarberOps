import { requireBarber } from "@/lib/auth/guards";
import { getBarberQueue } from "@/lib/actions/bookings";
import { QueueBoard } from "./queue-board";
import { KpiCard } from "@/components/ui/card";

export default async function BarberDashboardPage() {
  const { barberId } = await requireBarber();
  const bookings = await getBarberQueue(barberId);

  const waiting = bookings.filter((b) => b.status === "waiting").length;
  const inProgress = bookings.filter((b) => b.status === "in_progress").length;
  const completed = bookings.filter((b) => b.status === "completed").length;

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-2xl font-semibold text-ink">Today&apos;s queue</h1>
      <p className="mt-1 mb-6 text-sm text-ink-muted">
        {bookings.length} appointment{bookings.length === 1 ? "" : "s"} today
      </p>

      <div className="mb-8 grid grid-cols-3 gap-3">
        <KpiCard label="Waiting" value={String(waiting)} />
        <KpiCard label="In chair" value={String(inProgress)} />
        <KpiCard label="Completed" value={String(completed)} />
      </div>

      <QueueBoard barberId={barberId} initialBookings={bookings} />
    </main>
  );
}
