import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/cn";

function StepHeading({ step, title }: { step: number; title: string }) {
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <span className="font-display flex size-6 items-center justify-center rounded-full bg-charcoal text-xs font-semibold text-white">
        {step}
      </span>
      <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
    </div>
  );
}

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ serviceId?: string }>;
}) {
  const { serviceId } = await searchParams;

  const services = await prisma.service.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, priceCents: true, durationMinutes: true },
  });

  const barbers = await prisma.barber.findMany({
    where: { isActive: true },
    select: { id: true, bio: true, user: { select: { fullName: true } } },
  });

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-2xl font-semibold text-ink">Book an appointment</h1>
      <p className="mt-1 mb-8 text-sm text-ink-muted">
        Pick a service, then a barber, to see open times.
      </p>

      <section className="mb-10">
        <StepHeading step={1} title="Choose a service" />
        <ul className="flex flex-col gap-2.5">
          {services.map((service) => {
            const selected = serviceId === service.id;
            return (
              <li key={service.id}>
                <Link
                  href={`/book?serviceId=${service.id}`}
                  className={cn(
                    "block rounded-lg border px-4 py-3.5 transition-colors",
                    selected
                      ? "border-gold bg-gold-soft/40"
                      : "border-border bg-surface hover:border-charcoal"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-ink">{service.name}</span>
                    <span className="text-sm text-ink-muted">
                      ${(service.priceCents / 100).toFixed(2)} · {service.durationMinutes} min
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
          {!services.length && (
            <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-ink-muted">
              No services available yet.
            </p>
          )}
        </ul>
      </section>

      {serviceId && (
        <section>
          <StepHeading step={2} title="Choose a barber" />
          <ul className="flex flex-col gap-2.5">
            {barbers.map((barber) => (
              <li key={barber.id}>
                <Link
                  href={`/book/${barber.id}?serviceId=${serviceId}`}
                  className="flex items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3.5 transition-colors hover:border-charcoal"
                >
                  <span className="font-display flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-muted text-sm font-semibold text-ink">
                    {barber.user.fullName.charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <div className="font-medium text-ink">{barber.user.fullName}</div>
                    {barber.bio && <p className="text-sm text-ink-muted">{barber.bio}</p>}
                  </div>
                </Link>
              </li>
            ))}
            {!barbers.length && (
              <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-ink-muted">
                No barbers available yet.
              </p>
            )}
          </ul>
        </section>
      )}
    </main>
  );
}
