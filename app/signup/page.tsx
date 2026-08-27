import Link from "next/link";
import { signUp } from "@/lib/actions/auth";
import { Card } from "@/components/ui/card";
import { Label, inputClass } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="flex min-h-[calc(100vh-57px)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="font-display text-lg font-semibold text-ink">
            Barber<span className="text-gold">Ops</span>
          </p>
          <h1 className="font-display mt-4 text-2xl font-semibold text-ink">Create an account</h1>
          <p className="mt-1 text-sm text-ink-muted">Book and manage appointments.</p>
        </div>

        <Card className="p-6">
          {error && (
            <p className="mb-4 rounded-sm bg-error-bg px-3 py-2 text-sm text-error">{error}</p>
          )}
          <form action={signUp} className="flex flex-col gap-4">
            <div>
              <Label htmlFor="fullName">Full name</Label>
              <input
                id="fullName"
                name="fullName"
                placeholder="Jane Doe"
                required
                className={`${inputClass} w-full`}
              />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                required
                className={`${inputClass} w-full`}
              />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <input
                id="password"
                name="password"
                type="password"
                placeholder="At least 6 characters"
                required
                minLength={6}
                className={`${inputClass} w-full`}
              />
            </div>
            <Button type="submit" className="mt-2 w-full">
              Sign up
            </Button>
          </form>
        </Card>

        <p className="mt-6 text-center text-sm text-ink-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-ink underline underline-offset-2">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
