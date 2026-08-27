import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth/session";

export async function POST(request: NextRequest) {
  const { bookingId } = await request.json();
  if (!bookingId) {
    return NextResponse.json({ error: "bookingId is required" }, { status: 400 });
  }

  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: {
      id: true,
      customerId: true,
      service: { select: { name: true } },
      payment: { select: { id: true, amountCents: true, method: true, status: true } },
    },
  });

  if (!booking || booking.customerId !== session.userId) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  const payment = booking.payment;
  if (!payment || payment.method !== "online" || payment.status !== "unpaid") {
    return NextResponse.json({ error: "This booking isn't eligible for online payment" }, { status: 400 });
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL!;

  const checkoutSession = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: "usd",
          unit_amount: payment.amountCents,
          product_data: { name: booking.service?.name ?? "Barber service" },
        },
        quantity: 1,
      },
    ],
    metadata: { booking_id: bookingId },
    success_url: `${siteUrl}/booking-confirmation?booking_id=${bookingId}`,
    cancel_url: `${siteUrl}/bookings/${bookingId}`,
  });

  await prisma.payment.update({
    where: { id: payment.id },
    data: { stripeCheckoutSessionId: checkoutSession.id },
  });

  return NextResponse.json({ url: checkoutSession.url });
}
