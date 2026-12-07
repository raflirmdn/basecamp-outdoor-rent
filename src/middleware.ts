import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { SESSION_COOKIE } from "@/lib/constants";

// Lapisan pertama proteksi rute. Otorisasi juga diperiksa ulang di setiap Server Action.
export async function middleware(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  let role: string | null = null;
  if (token && process.env.AUTH_SECRET) {
    try {
      const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.AUTH_SECRET));
      role = typeof payload.role === "string" ? payload.role : null;
    } catch {
      role = null;
    }
  }
  const path = req.nextUrl.pathname;
  if (!role) return NextResponse.redirect(new URL("/login", req.url));
  if (path.startsWith("/admin") && role !== "admin") return NextResponse.redirect(new URL("/pelanggan/pesanan", req.url));
  if (path.startsWith("/pelanggan") && role !== "pelanggan") return NextResponse.redirect(new URL("/admin", req.url));
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/pelanggan/:path*"] };
