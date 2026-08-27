"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function PayOnlineButton({ bookingId }: { bookingId: string }) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function payNow() {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout/create-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId }),
      });
      const { url, error: checkoutError } = await res.json();
      if (checkoutError) throw new Error(checkoutError);
      window.location.href = url;
    } catch (err) {
      setError((err as Error).message);
      setIsLoading(false);
    }
  }

  return (
    <div>
      <Button onClick={payNow} disabled={isLoading} size="sm">
        {isLoading ? "Redirecting…" : "Pay online"}
      </Button>
      {error && <p className="mt-1 text-sm text-error">{error}</p>}
    </div>
  );
}
