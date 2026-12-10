import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Next 16 : middleware -> proxy (runtime Node). Grille de session legere par presence de
// cookie ; la validite reelle est verifiee cote serveur (auth()) dans les layouts proteges.
const PUBLIC_PREFIXES = [
  "/login",
  "/premiere-connexion",
  "/offline",
  "/privacy",
  "/api/health",
  "/api/auth",
  "/api/mcp",
  "/vitrine",
];

function isPublic(pathname: string): boolean {
  return PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

function hasSessionCookie(req: NextRequest): boolean {
  return req.cookies
    .getAll()
    .some(
      (c) =>
        c.name.startsWith("authjs.session-token") ||
        c.name.startsWith("__Secure-authjs.session-token"),
    );
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (isPublic(pathname) || hasSessionCookie(req)) return NextResponse.next();
  // Une API ne redirige jamais vers /login : la file hors ligne prendrait la page de connexion pour un succès.
  if (pathname.startsWith("/api/")) return NextResponse.json({ ok: false, error: "Session expirée" }, { status: 401 });
  const url = new URL("/login", req.url);
  url.searchParams.set("callbackUrl", pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.svg|icon.svg|icons/|manifest.webmanifest|sw.js|offline).*)",
  ],
};
