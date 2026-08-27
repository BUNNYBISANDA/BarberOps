import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const PROTECTED_PREFIXES = ["/admin", "/barber", "/bookings", "/book"];

const encodedKey = new TextEncoder().encode(process.env.AUTH_SECRET);

// Optimistic check only: reads the session cookie, does not hit the
// database. Real authorization still happens in lib/auth/guards.ts and in
// each Server Action / Route Handler — see the Next.js authentication guide.
async function hasValidSession(request: NextRequest) {
  const cookie = request.cookies.get("session")?.value;
  if (!cookie) return false;
  try {
    await jwtVerify(cookie, encodedKey, { algorithms: ["HS256"] });
    return true;
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isProtected && !(await hasValidSession(request))) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
