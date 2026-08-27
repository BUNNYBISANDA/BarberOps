"use server";

import { prisma } from "@/lib/prisma";

const SLOT_STEP_MINUTES = 15;

export interface TimeSlot {
  startsAt: string;
  endsAt: string;
}

// Computes open slots for a barber/service/date server-side. Never trust a
// client-computed slot — this is re-run authoritatively by createBooking
// before insert, with the DB EXCLUDE constraint as the final guard.
export async function getAvailableSlots(params: {
  barberId: string;
  serviceId: string;
  date: string; // "YYYY-MM-DD"
}): Promise<TimeSlot[]> {
  const { barberId, serviceId, date } = params;
  const dayStart = new Date(`${date}T00:00:00.000Z`);
  const dayEnd = new Date(`${date}T23:59:59.999Z`);

  const service = await prisma.service.findUnique({
    where: { id: serviceId },
    select: { durationMinutes: true },
  });
  if (!service) return [];

  const weekday = dayStart.getUTCDay();

  const [availability, timeOff, existingBookings] = await Promise.all([
    prisma.availability.findMany({
      where: { barberId, weekday },
      select: { startTime: true, endTime: true },
    }),
    prisma.timeOff.findMany({
      where: { barberId, startsAt: { lt: dayEnd }, endsAt: { gt: dayStart } },
      select: { startsAt: true, endsAt: true },
    }),
    prisma.booking.findMany({
      where: {
        barberId,
        status: { in: ["waiting", "in_progress"] },
        scheduledAt: { gte: dayStart, lt: dayEnd },
      },
      select: { scheduledAt: true, endsAt: true },
    }),
  ]);

  if (!availability.length) return [];

  const durationMs = service.durationMinutes * 60_000;
  const stepMs = SLOT_STEP_MINUTES * 60_000;

  const blocked = [
    ...timeOff.map((t) => ({
      start: t.startsAt.getTime(),
      end: t.endsAt.getTime(),
    })),
    ...existingBookings.map((b) => ({
      start: b.scheduledAt.getTime(),
      end: b.endsAt.getTime(),
    })),
  ];

  const now = Date.now();
  const slots: TimeSlot[] = [];

  for (const window of availability) {
    const windowStart = new Date(`${date}T${window.startTime}Z`).getTime();
    const windowEnd = new Date(`${date}T${window.endTime}Z`).getTime();

    for (
      let candidateStart = windowStart;
      candidateStart + durationMs <= windowEnd;
      candidateStart += stepMs
    ) {
      if (candidateStart < now) continue;

      const candidateEnd = candidateStart + durationMs;
      const overlaps = blocked.some(
        (b) => candidateStart < b.end && candidateEnd > b.start
      );
      if (!overlaps) {
        slots.push({
          startsAt: new Date(candidateStart).toISOString(),
          endsAt: new Date(candidateEnd).toISOString(),
        });
      }
    }
  }

  return slots;
}
