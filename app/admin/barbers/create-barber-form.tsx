"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Label, inputClass } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

export function CreateBarberForm() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(formData: FormData) {
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/set-role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.get("email"),
          fullName: formData.get("fullName"),
          bio: formData.get("bio"),
          password: formData.get("password"),
          role: "barber",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create barber");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="p-5">
      <h2 className="font-display text-sm font-semibold text-ink">Add a barber</h2>
      <p className="mt-1 mb-4 text-xs text-ink-muted">
        Sets an initial password for their login — share it with them directly
        so they can sign in and change it.
      </p>
      <form action={onSubmit} className="flex flex-col gap-3">
        <div>
          <Label htmlFor="fullName">Full name</Label>
          <input id="fullName" name="fullName" required className={`${inputClass} w-full`} />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <input
            id="email"
            name="email"
            type="email"
            required
            className={`${inputClass} w-full`}
          />
        </div>
        <div>
          <Label htmlFor="password">Initial password</Label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            className={`${inputClass} w-full`}
          />
        </div>
        <div>
          <Label htmlFor="bio">Bio (optional)</Label>
          <input id="bio" name="bio" className={`${inputClass} w-full`} />
        </div>
        {error && <p className="text-sm text-error">{error}</p>}
        <Button type="submit" disabled={isSubmitting} className="mt-1">
          {isSubmitting ? "Creating…" : "Create barber"}
        </Button>
      </form>
    </Card>
  );
}
