import { requireRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import {
  getBookingsAndRevenueReport,
  getNoShowCancellationReport,
  getBarberPerformanceReport,
} from "@/lib/actions/reports";
import { KpiCard, Card } from "@/components/ui/card";
import { Label, inputClass } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

function defaultFrom() {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().slice(0, 10);
}

function defaultTo() {
  return new Date().toISOString().slice(0, 10);
}

const th = "py-2 pr-4 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted";
const td = "py-2.5 pr-4 text-sm text-ink";

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  await requireRole("admin");
  const { from = defaultFrom(), to = defaultTo() } = await searchParams;

  const barbers = await prisma.barber.findMany({
    select: { id: true, user: { select: { fullName: true } } },
  });
  const barberNames = new Map(barbers.map((b) => [b.id, b.user.fullName]));

  const range = { from: `${from}T00:00:00.000Z`, to: `${to}T23:59:59.999Z` };

  const [summary, noShow, performance] = await Promise.all([
    getBookingsAndRevenueReport(range),
    getNoShowCancellationReport(range),
    getBarberPerformanceReport(range),
  ]);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-2xl font-semibold text-ink">Reports</h1>
      <p className="mt-1 mb-8 text-sm text-ink-muted">
        {from} to {to}
      </p>

      <form className="mb-8 flex items-end gap-3">
        <div>
          <Label htmlFor="from">From</Label>
          <input id="from" type="date" name="from" defaultValue={from} className={inputClass} />
        </div>
        <div>
          <Label htmlFor="to">To</Label>
          <input id="to" type="date" name="to" defaultValue={to} className={inputClass} />
        </div>
        <Button type="submit">Update</Button>
      </form>

      <section className="mb-10 grid grid-cols-3 gap-3">
        <KpiCard label="Bookings" value={String(summary.totalBookings)} />
        <KpiCard label="Completed" value={String(summary.completedBookings)} />
        <KpiCard
          label="Revenue"
          value={`$${(summary.revenueCents / 100).toFixed(2)}`}
        />
      </section>

      <section className="mb-10">
        <h2 className="font-display mb-3 text-lg font-semibold text-ink">
          No-show / cancellation rate
        </h2>
        <Card className="overflow-x-auto p-5">
          <table className="w-full min-w-[420px] border-collapse">
            <thead>
              <tr className="border-b border-border">
                <th className={th}>Barber</th>
                <th className={th}>Total</th>
                <th className={th}>No-shows</th>
                <th className={th}>Cancelled</th>
              </tr>
            </thead>
            <tbody>
              {noShow.map((row) => (
                <tr key={row.barberId} className="border-b border-border last:border-0">
                  <td className={td}>{barberNames.get(row.barberId) ?? row.barberId}</td>
                  <td className={td}>{row.total}</td>
                  <td className={td}>
                    {row.noShow} <span className="text-ink-muted">({(row.noShowRate * 100).toFixed(0)}%)</span>
                  </td>
                  <td className={td}>
                    {row.cancelled}{" "}
                    <span className="text-ink-muted">({(row.cancellationRate * 100).toFixed(0)}%)</span>
                  </td>
                </tr>
              ))}
              {!noShow.length && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-sm text-ink-muted">
                    No data for this range.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Card>
      </section>

      <section>
        <h2 className="font-display mb-3 text-lg font-semibold text-ink">
          Per-barber performance
        </h2>
        <Card className="overflow-x-auto p-5">
          <table className="w-full min-w-[480px] border-collapse">
            <thead>
              <tr className="border-b border-border">
                <th className={th}>Barber</th>
                <th className={th}>Completed</th>
                <th className={th}>Revenue</th>
                <th className={th}>Scheduled min</th>
                <th className={th}>Actual min</th>
              </tr>
            </thead>
            <tbody>
              {performance.map((row) => (
                <tr key={row.barberId} className="border-b border-border last:border-0">
                  <td className={td}>{barberNames.get(row.barberId) ?? row.barberId}</td>
                  <td className={td}>{row.completedCount}</td>
                  <td className={td}>${(row.revenueCents / 100).toFixed(2)}</td>
                  <td className={td}>{row.totalScheduledMinutes}</td>
                  <td className={td}>{row.totalActualMinutes.toFixed(0)}</td>
                </tr>
              ))}
              {!performance.length && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-sm text-ink-muted">
                    No data for this range.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Card>
      </section>
    </main>
  );
}
