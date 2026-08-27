"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { requireUser, requireRole, getOwnBarberId } from "@/lib/auth/guards";
import type { BookingStatus, PaymentMethod } from "@/lib/types/database";

function isOverlapViolation(err: unknown): boolean {
  if (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    err.code === "P2004"
  ) {
    return true;
  }
  const message = err instanceof Error ? err.message : String(err);
  return message.includes("bookings_no_overlap");
}

export async function createBooking(params: {
  barberId: string;
  serviceId: string;
  startsAt: string; // ISO
  paymentMethod: PaymentMethod;
}) {
  const session = await requireRole("customer");

  const service = await prisma.service.findUnique({
    where: { id: params.serviceId },
    select: { durationMinutes: true, priceCents: true },
  });
  if (!service) throw new Error("Service not found.");

  const scheduledAt = new Date(params.startsAt);
  const endsAt = new Date(scheduledAt.getTime() + service.durationMinutes * 60_000);

  try {
    const { bookingId, paymentId } = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.create({
        data: {
          customerId: session.userId,
          barberId: params.barberId,
          serviceId: params.serviceId,
          scheduledAt,
          endsAt,
        },
        select: { id: true },
      });

      const payment = await tx.payment.create({
        data: {
          bookingId: booking.id,
          method: params.paymentMethod,
          amountCents: service.priceCents,
        },
        select: { id: true },
      });

      return { bookingId: booking.id, paymentId: payment.id };
    });

    revalidatePath("/bookings");
    return { bookingId, paymentId };
  } catch (err) {
    if (isOverlapViolation(err)) {
      throw new Error(
        "That slot was just taken by someone else. Please pick another time."
      );
    }
    throw err;
  }
}

export async function cancelBooking(bookingId: string) {
  const session = await requireUser();

  const result = await prisma.booking.updateMany({
    where: { id: bookingId, customerId: session.userId },
    data: { status: "cancelled", cancelledAt: new Date() },
  });
  if (result.count === 0) throw new Error("Booking not found.");

  revalidatePath("/bookings");
}

const VALID_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  waiting: ["in_progress", "cancelled", "no_show"],
  in_progress: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
  no_show: [],
};

// Barber-driven status transitions. Enforces the "one in_progress booking
// per barber at a time" rule here (a soft business rule, not a DB
// constraint) and rejects invalid transitions.
export async function updateBookingStatus(params: {
  bookingId: string;
  nextStatus: BookingStatus;
}) {
  const session = await requireUser();

  const current = await prisma.booking.findUnique({
    where: { id: params.bookingId },
    select: { status: true, barberId: true },
  });
  if (!current) throw new Error("Booking not found.");

  if (session.role === "barber") {
    const ownBarberId = await getOwnBarberId(session.userId);
    if (current.barberId !== ownBarberId) throw new Error("Not authorized.");
  } else if (session.role !== "admin") {
    throw new Error("Not authorized.");
  }

  const allowed = VALID_TRANSITIONS[current.status];
  if (!allowed.includes(params.nextStatus)) {
    throw new Error(`Cannot move booking from ${current.status} to ${params.nextStatus}.`);
  }

  if (params.nextStatus === "in_progress") {
    const activeBooking = await prisma.booking.findFirst({
      where: { barberId: current.barberId, status: "in_progress" },
      select: { id: true },
    });
    if (activeBooking) {
      throw new Error("Finish the current booking before starting another.");
    }
  }

  const timestampField =
    params.nextStatus === "in_progress"
      ? { startedAt: new Date() }
      : params.nextStatus === "completed"
        ? { completedAt: new Date() }
        : params.nextStatus === "cancelled"
          ? { cancelledAt: new Date() }
          : {};

  await prisma.booking.update({
    where: { id: params.bookingId },
    data: { status: params.nextStatus, ...timestampField },
  });

  revalidatePath("/barber/dashboard");
  revalidatePath("/bookings");
}

// Polling target for components/queue-status.tsx (was a Supabase Realtime
// subscription on the bookings/payments tables).
export async function getBookingQueueStatus(bookingId: string) {
  const session = await requireUser();

  const select = {
    status: true,
    queuePosition: true,
    payment: { select: { status: true } },
  } satisfies Prisma.BookingSelect;

  let booking;
  if (session.role === "admin") {
    booking = await prisma.booking.findUnique({ where: { id: bookingId }, select });
  } else {
    const ownBarberId = await getOwnBarberId(session.userId);
    booking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        OR: [
          { customerId: session.userId },
          ...(ownBarberId ? [{ barberId: ownBarberId }] : []),
        ],
      },
      select,
    });
  }
  if (!booking) throw new Error("Booking not found.");

  return {
    status: booking.status,
    queuePosition: booking.queuePosition,
    paymentStatus: booking.payment?.status ?? "unpaid",
  };
}

// Polling target for app/barber/dashboard/queue-board.tsx (was a Supabase
// Realtime subscription on the bookings/payments tables).
export async function getBarberQueue(barberId: string) {
  const session = await requireUser();
  if (session.role === "barber") {
    const ownBarberId = await getOwnBarberId(session.userId);
    if (ownBarberId !== barberId) throw new Error("Not authorized.");
  } else if (session.role !== "admin") {
    throw new Error("Not authorized.");
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(todayStart);
  todayEnd.setDate(todayEnd.getDate() + 1);

  const bookings = await prisma.booking.findMany({
    where: {
      barberId,
      scheduledAt: { gte: todayStart, lt: todayEnd },
      status: { not: "cancelled" },
    },
    orderBy: { scheduledAt: "asc" },
    select: {
      id: true,
      status: true,
      queuePosition: true,
      scheduledAt: true,
      notes: true,
      customer: { select: { fullName: true } },
      service: { select: { name: true } },
      payment: { select: { id: true, method: true, status: true } },
    },
  });

  return bookings;
}
