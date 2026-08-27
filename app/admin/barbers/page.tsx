import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";
import { updateBarber } from "@/lib/actions/admin";
import { CreateBarberForm } from "./create-barber-form";
import { Badge } from "@/components/ui/badge";

export default async function AdminBarbersPage() {
  await requireRole("admin");

  const barbers = await prisma.barber.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      isActive: true,
      user: { select: { fullName: true, phone: true } },
    },
  });

  async function toggleActive(formData: FormData) {
    "use server";
    await updateBarber(String(formData.get("id")), {
      isActive: formData.get("isActive") === "true",
    });
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-2xl font-semibold text-ink">Barbers</h1>
      <p className="mt-1 mb-8 text-sm text-ink-muted">
        {barbers.length} barber{barbers.length === 1 ? "" : "s"}
      </p>

      <ul className="mb-8 flex flex-col gap-2">
        {barbers.map((barber) => (
          <li
            key={barber.id}
            className="flex items-center justify-between rounded-lg border border-border bg-surface px-4 py-3.5"
          >
            <div className="flex items-center gap-3">
              <span className="font-display flex size-9 items-center justify-center rounded-full bg-surface-muted text-sm font-semibold text-ink">
                {barber.user.fullName.charAt(0).toUpperCase()}
              </span>
              <div>
                <div className="font-medium text-ink">{barber.user.fullName}</div>
                <Badge tone={barber.isActive ? "success" : "neutral"}>
                  {barber.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
            </div>
            <form action={toggleActive}>
              <input type="hidden" name="id" value={barber.id} />
              <input type="hidden" name="isActive" value={(!barber.isActive).toString()} />
              <button type="submit" className="text-sm font-medium text-ink underline underline-offset-2">
                {barber.isActive ? "Deactivate" : "Activate"}
              </button>
            </form>
          </li>
        ))}
        {!barbers.length && (
          <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-ink-muted">
            No barbers yet.
          </p>
        )}
      </ul>

      <CreateBarberForm />
    </main>
  );
}
