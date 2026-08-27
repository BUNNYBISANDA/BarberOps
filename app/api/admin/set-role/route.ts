import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth/session";

// Creates a barber (or admin) account. Only reachable by an existing admin —
// checked below before any write runs. Barbers must never be able to
// self-elevate. The admin sets an initial password directly (no email
// provider in this stack); the new account can log in with it immediately.
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  if (session.role !== "admin") {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }

  const { email, fullName, password, role, bio } = await request.json();
  if (
    !email ||
    !fullName ||
    !password ||
    typeof password !== "string" ||
    password.length < 8 ||
    !["barber", "admin"].includes(role)
  ) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "An account with that email already exists." }, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: { email, fullName, passwordHash, role },
    });
    if (role === "barber") {
      await tx.barber.create({
        data: { userId: created.id, bio: bio || null },
      });
    }
    return created;
  });

  return NextResponse.json({ userId: user.id });
}
