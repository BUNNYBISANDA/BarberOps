"use server";

import { prisma } from "@/lib/prisma";

// Three concrete reports only — no generic report builder. Each is a plain
// aggregate query over bookings/payments for a date range. Callers (the
// admin reports page) are responsible for the requireRole("admin") check.

export async function getBookingsAndRevenueReport(params: {
  from: string; // ISO date
  to: string; // ISO date
  barberId?: string;
}) {
  const bookings = await prisma.booking.findMany({
    where: {
      scheduledAt: { gte: new Date(params.from), lte: new Date(params.to) },
      ...(params.barberId ? { barberId: params.barberId } : {}),
    },
    select: {
      status: true,
      payment: { select: { amountCents: true, status: true } },
    },
  });

  const completed = bookings.filter((b) => b.status === "completed");
  const revenueCents = completed.reduce((sum, b) => {
    return b.payment?.status === "paid" ? sum + b.payment.amountCents : sum;
  }, 0);

  return {
    totalBookings: bookings.length,
    completedBookings: completed.length,
    revenueCents,
  };
}

export async function getNoShowCancellationReport(params: {
  from: string;
  to: string;
}) {
  const bookings = await prisma.booking.findMany({
    where: {
      scheduledAt: { gte: new Date(params.from), lte: new Date(params.to) },
    },
    select: { barberId: true, status: true },
  });

  const byBarber = new Map<
    string,
    { total: number; noShow: number; cancelled: number }
  >();

  for (const booking of bookings) {
    const entry = byBarber.get(booking.barberId) ?? {
      total: 0,
      noShow: 0,
      cancelled: 0,
    };
    entry.total += 1;
    if (booking.status === "no_show") entry.noShow += 1;
    if (booking.status === "cancelled") entry.cancelled += 1;
    byBarber.set(booking.barberId, entry);
  }

  return Array.from(byBarber.entries()).map(([barberId, stats]) => ({
    barberId,
    ...stats,
    noShowRate: stats.total ? stats.noShow / stats.total : 0,
    cancellationRate: stats.total ? stats.cancelled / stats.total : 0,
  }));
}

export async function getBarberPerformanceReport(params: {
  from: string;
  to: string;
}) {
  const bookings = await prisma.booking.findMany({
    where: {
      scheduledAt: { gte: new Date(params.from), lte: new Date(params.to) },
      status: "completed",
    },
    select: {
      barberId: true,
      startedAt: true,
      completedAt: true,
      service: { select: { durationMinutes: true } },
      payment: { select: { amountCents: true, status: true } },
    },
  });

  const byBarber = new Map<
    string,
    {
      completedCount: number;
      revenueCents: number;
      totalScheduledMinutes: number;
      totalActualMinutes: number;
    }
  >();

  for (const booking of bookings) {
    const entry = byBarber.get(booking.barberId) ?? {
      completedCount: 0,
      revenueCents: 0,
      totalScheduledMinutes: 0,
      totalActualMinutes: 0,
    };
    entry.completedCount += 1;

    if (booking.payment?.status === "paid") {
      entry.revenueCents += booking.payment.amountCents;
    }
    entry.totalScheduledMinutes += booking.service.durationMinutes;

    if (booking.startedAt && booking.completedAt) {
      const actualMinutes =
        (booking.completedAt.getTime() - booking.startedAt.getTime()) / 60_000;
      entry.totalActualMinutes += actualMinutes;
    }

    byBarber.set(booking.barberId, entry);
  }

  return Array.from(byBarber.entries()).map(([barberId, stats]) => ({
    barberId,
    ...stats,
  }));
}
