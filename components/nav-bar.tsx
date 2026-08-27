import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth/session";
import { signOut } from "@/lib/actions/auth";
import { NavLinks } from "@/components/nav-links";

export async function NavBar() {
  const session = await getSession();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { fullName: true },
  });

  const links =
    session.role === "admin"
      ? [
          { href: "/admin/services", label: "Services" },
          { href: "/admin/barbers", label: "Barbers" },
          { href: "/admin/reports", label: "Reports" },
        ]
      : session.role === "barber"
        ? [
            { href: "/barber/dashboard", label: "Dashboard" },
            { href: "/barber/schedule", label: "Schedule" },
          ]
        : [
            { href: "/book", label: "Book" },
            { href: "/bookings", label: "My bookings" },
          ];

  const initial = user?.fullName?.trim().charAt(0).toUpperCase() ?? "?";

  return (
    <header className="border-b border-charcoal bg-charcoal">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="font-display flex items-center gap-1.5 text-base font-semibold text-white">
            Barber<span className="text-gold">Ops</span>
          </Link>
          <NavLinks links={links} />
        </div>
        <form action={signOut} className="flex items-center gap-3">
          <span className="hidden items-center gap-2 sm:flex">
            <span className="font-display flex size-7 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-white">
              {initial}
            </span>
            <span className="text-sm text-white/70">{user?.fullName}</span>
          </span>
          <button
            type="submit"
            className="rounded-sm px-2.5 py-1.5 text-sm text-white/60 transition-colors hover:bg-white/5 hover:text-white"
          >
            Sign out
          </button>
        </form>
      </div>
    </header>
  );
}
