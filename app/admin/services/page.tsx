import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";
import { createService, updateService } from "@/lib/actions/admin";
import { Card } from "@/components/ui/card";
import { Label, inputClass } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default async function AdminServicesPage() {
  await requireRole("admin");

  const services = await prisma.service.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, priceCents: true, durationMinutes: true, isActive: true },
  });

  async function addService(formData: FormData) {
    "use server";
    await createService({
      name: String(formData.get("name")),
      priceCents: Math.round(Number(formData.get("price")) * 100),
      durationMinutes: Number(formData.get("duration")),
    });
  }

  async function toggleActive(formData: FormData) {
    "use server";
    await updateService(String(formData.get("id")), {
      isActive: formData.get("isActive") === "true",
    });
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-2xl font-semibold text-ink">Services</h1>
      <p className="mt-1 mb-8 text-sm text-ink-muted">
        {services.length} service{services.length === 1 ? "" : "s"}
      </p>

      <ul className="mb-8 flex flex-col gap-2">
        {services.map((service) => (
          <li
            key={service.id}
            className="flex items-center justify-between rounded-lg border border-border bg-surface px-4 py-3.5"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-medium text-ink">{service.name}</span>
                <Badge tone={service.isActive ? "success" : "neutral"}>
                  {service.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
              <div className="mt-1 text-sm text-ink-muted">
                ${(service.priceCents / 100).toFixed(2)} · {service.durationMinutes} min
              </div>
            </div>
            <form action={toggleActive}>
              <input type="hidden" name="id" value={service.id} />
              <input type="hidden" name="isActive" value={(!service.isActive).toString()} />
              <button type="submit" className="text-sm font-medium text-ink underline underline-offset-2">
                {service.isActive ? "Deactivate" : "Activate"}
              </button>
            </form>
          </li>
        ))}
        {!services.length && (
          <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-ink-muted">
            No services yet.
          </p>
        )}
      </ul>

      <Card className="p-5">
        <h2 className="font-display mb-4 text-sm font-semibold text-ink">Add a service</h2>
        <form action={addService} className="flex flex-wrap items-end gap-3">
          <div>
            <Label htmlFor="name">Name</Label>
            <input id="name" name="name" required className={inputClass} />
          </div>
          <div>
            <Label htmlFor="price">Price ($)</Label>
            <input
              id="price"
              name="price"
              type="number"
              step="0.01"
              min="0"
              required
              className={`${inputClass} w-28`}
            />
          </div>
          <div>
            <Label htmlFor="duration">Duration (min)</Label>
            <input
              id="duration"
              name="duration"
              type="number"
              min="1"
              required
              className={`${inputClass} w-28`}
            />
          </div>
          <Button type="submit">Add service</Button>
        </form>
      </Card>
    </main>
  );
}
