"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser, getOwnBarberId } from "@/lib/auth/guards";

// Barber confirms an in-person payment. Restricted to `method = 'at_shop'`
// rows on the barber's own bookings — was enforced by RLS, now an explicit
// scoped `updateMany` (was: `payments_mark_paid_at_shop_by_barber`).
export async function markPaidAtShop(paymentId: string) {
  const session = await requireUser();
  const ownBarberId = await getOwnBarberId(session.userId);
  if (!ownBarberId) throw new Error("You must be signed in as a barber.");

  const result = await prisma.payment.updateMany({
    where: {
      id: paymentId,
      method: "at_shop",
      booking: { barberId: ownBarberId },
    },
    data: {
      status: "paid",
      paidAt: new Date(),
      markedPaidById: session.userId,
    },
  });
  if (result.count === 0) throw new Error("Payment not found.");

  revalidatePath("/barber/dashboard");
  revalidatePath("/bookings");
}
