import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { BookingForm } from "./booking-form";

export default async function BookBarberPage({
  params,
  searchParams,
}: {
  params: Promise<{ barberId: string }>;
  searchParams: Promise<{ serviceId?: string }>;
}) {
  const { barberId } = await params;
  const { serviceId } = await searchParams;
  if (!serviceId) notFound();

  const [barber, service] = await Promise.all([
    prisma.barber.findUnique({
      where: { id: barberId },
      select: { id: true, user: { select: { fullName: true } } },
    }),
    prisma.service.findUnique({
      where: { id: serviceId },
      select: { id: true, name: true, priceCents: true, durationMinutes: true },
    }),
  ]);

  if (!barber || !service) notFound();

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-2xl font-semibold text-ink">
        Book with {barber.user.fullName}
      </h1>
      <p className="mt-1 mb-8 text-sm text-ink-muted">
        {service.name} · ${(service.priceCents / 100).toFixed(2)} · {service.durationMinutes} min
      </p>
      <BookingForm barberId={barberId} serviceId={service.id} />
    </main>
  );
}
