import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

// Stripe is the single source of truth for online payment status — the
// booking-confirmation page must never flip payments.status itself. This
// handler is idempotent: Stripe can and will redeliver events, so every
// write here first checks the row isn't already in the target state.
export async function POST(request: NextRequest) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const rawBody = await request.text();

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    return NextResponse.json(
      { error: `Webhook signature verification failed: ${(err as Error).message}` },
      { status: 400 }
    );
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const bookingId = session.metadata?.booking_id;
    if (!bookingId) return NextResponse.json({ received: true });

    const payment = await prisma.payment.findUnique({
      where: { bookingId },
      select: { id: true, status: true },
    });

    if (payment && payment.status !== "paid") {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "paid",
          paidAt: new Date(),
          stripePaymentIntentId:
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : (session.payment_intent?.id ?? null),
        },
      });
    }
  }

  return NextResponse.json({ received: true });
}
