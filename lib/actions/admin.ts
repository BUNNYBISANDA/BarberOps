"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser, requireRole, getOwnBarberId } from "@/lib/auth/guards";

// Services CRUD (admin-only).

export async function createService(params: {
  name: string;
  priceCents: number;
  durationMinutes: number;
}) {
  await requireRole("admin");
  await prisma.service.create({
    data: {
      name: params.name,
      priceCents: params.priceCents,
      durationMinutes: params.durationMinutes,
    },
  });
  revalidatePath("/admin/services");
}

export async function updateService(
  serviceId: string,
  params: Partial<{
    name: string;
    priceCents: number;
    durationMinutes: number;
    isActive: boolean;
  }>
) {
  await requireRole("admin");
  await prisma.service.update({
    where: { id: serviceId },
    data: params,
  });
  revalidatePath("/admin/services");
}

// Barbers: bio/active-flag management. Account creation (the User + Barber
// rows) requires admin privileges and lives in
// app/api/admin/set-role/route.ts, not here — this action only edits an
// existing barber's shop-facing fields.

export async function updateBarber(
  barberId: string,
  params: Partial<{ bio: string; isActive: boolean }>
) {
  await requireRole("admin");
  await prisma.barber.update({
    where: { id: barberId },
    data: params,
  });
  revalidatePath("/admin/barbers");
}

async function assertAdminOrOwnBarber(barberId: string) {
  const session = await requireUser();
  if (session.role === "admin") return session;
  if (session.role === "barber") {
    const ownBarberId = await getOwnBarberId(session.userId);
    if (ownBarberId === barberId) return session;
  }
  throw new Error("Not authorized.");
}

export async function setBarberAvailability(params: {
  barberId: string;
  weekday: number;
  startTime: string; // "HH:MM"
  endTime: string; // "HH:MM"
}) {
  await assertAdminOrOwnBarber(params.barberId);
  await prisma.availability.create({
    data: {
      barberId: params.barberId,
      weekday: params.weekday,
      startTime: params.startTime,
      endTime: params.endTime,
    },
  });
  revalidatePath("/barber/schedule");
  revalidatePath("/admin/barbers");
}

export async function removeAvailabilitySlot(availabilityId: string) {
  const slot = await prisma.availability.findUnique({
    where: { id: availabilityId },
    select: { barberId: true },
  });
  if (!slot) throw new Error("Availability slot not found.");
  await assertAdminOrOwnBarber(slot.barberId);

  await prisma.availability.delete({ where: { id: availabilityId } });
  revalidatePath("/barber/schedule");
  revalidatePath("/admin/barbers");
}
