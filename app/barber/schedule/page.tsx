import { prisma } from "@/lib/prisma";
import { requireBarber } from "@/lib/auth/guards";
import { setBarberAvailability, removeAvailabilitySlot } from "@/lib/actions/admin";
import { Card } from "@/components/ui/card";
import { Label, inputClass } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default async function BarberSchedulePage() {
  const { barberId } = await requireBarber();

  const slots = await prisma.availability.findMany({
    where: { barberId },
    orderBy: { weekday: "asc" },
    select: { id: true, weekday: true, startTime: true, endTime: true },
  });

  async function addSlot(formData: FormData) {
    "use server";
    await setBarberAvailability({
      barberId,
      weekday: Number(formData.get("weekday")),
      startTime: String(formData.get("startTime")),
      endTime: String(formData.get("endTime")),
    });
  }

  async function removeSlot(formData: FormData) {
    "use server";
    await removeAvailabilitySlot(String(formData.get("id")));
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-2xl font-semibold text-ink">My availability</h1>
      <p className="mt-1 mb-8 text-sm text-ink-muted">
        Set the hours customers can book you for.
      </p>

      <ul className="mb-8 flex flex-col gap-2">
        {slots.map((slot) => (
          <li
            key={slot.id}
            className="flex items-center justify-between rounded-lg border border-border bg-surface px-4 py-3"
          >
            <span className="text-sm text-ink">
              <span className="font-medium">{WEEKDAYS[slot.weekday]}</span>{" "}
              <span className="text-ink-muted">
                {slot.startTime.slice(0, 5)}–{slot.endTime.slice(0, 5)}
              </span>
            </span>
            <form action={removeSlot}>
              <input type="hidden" name="id" value={slot.id} />
              <button type="submit" className="text-sm text-error hover:underline">
                Remove
              </button>
            </form>
          </li>
        ))}
        {!slots.length && (
          <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-ink-muted">
            No availability set yet.
          </p>
        )}
      </ul>

      <Card className="p-5">
        <h2 className="font-display mb-4 text-sm font-semibold text-ink">Add a slot</h2>
        <form action={addSlot} className="flex flex-wrap items-end gap-3">
          <div>
            <Label htmlFor="weekday">Day</Label>
            <select id="weekday" name="weekday" className={inputClass} defaultValue="1">
              {WEEKDAYS.map((day, index) => (
                <option key={day} value={index}>
                  {day}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="startTime">Start</Label>
            <input
              id="startTime"
              type="time"
              name="startTime"
              defaultValue="09:00"
              required
              className={inputClass}
            />
          </div>
          <div>
            <Label htmlFor="endTime">End</Label>
            <input
              id="endTime"
              type="time"
              name="endTime"
              defaultValue="17:00"
              required
              className={inputClass}
            />
          </div>
          <Button type="submit">Add</Button>
        </form>
      </Card>
    </main>
  );
}
