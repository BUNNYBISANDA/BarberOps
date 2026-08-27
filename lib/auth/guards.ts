import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth/session";
import type { UserRole } from "@/lib/types/database";

export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function requireRole(role: UserRole) {
  const session = await requireUser();
  if (session.role !== role) redirect("/");
  return session;
}

// Resolves the Barber row owned by a given user, or null if they aren't a
// barber. Used to scope barber-self actions (was `is_barber_self` in RLS).
export async function getOwnBarberId(userId: string): Promise<string | null> {
  const barber = await prisma.barber.findUnique({
    where: { userId },
    select: { id: true },
  });
  return barber?.id ?? null;
}

// Like requireRole("barber"), but also resolves and returns the caller's
// own barberId (redirects home if they have no barber row).
export async function requireBarber() {
  const session = await requireRole("barber");
  const barberId = await getOwnBarberId(session.userId);
  if (!barberId) redirect("/");
  return { ...session, barberId };
}
