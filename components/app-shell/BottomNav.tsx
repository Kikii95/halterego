"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Embleme } from "@/components/signature/Embleme";
import { Picto, type NomPicto } from "@/components/signature/Picto";
import { APP } from "@/core/constants";

// La navigation (DA § 2).
// `aussi` : les pages qui vivent sous cette entrée (le suivi se lit depuis le Bilan).
const ITEMS: { href: string; label: string; picto: NomPicto; aussi?: string }[] = [
  { href: "/", label: "Aujourd'hui", picto: "jour" },
  { href: "/seance", label: "Séance", picto: "seance" },
  { href: "/repas", label: "Repas", picto: "repas" },
  { href: "/bilan", label: "Bilan", picto: "bilan", aussi: "/suivi" },
  { href: "/settings", label: "Réglages", picto: "reglages" },
];

function isActive(pathname: string, href: string, aussi?: string): boolean {
  if (href === "/") return pathname === "/";
  return [href, aussi].some((h) => h && (pathname === h || pathname.startsWith(`${h}/`)));
}

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="nav-app pb-safe" aria-label="Navigation principale">
      <Link href="/" className="nav-app__marque" aria-label={`${APP.NAME}, aujourd'hui`}>
        <Embleme />
        <span>{APP.NAME}</span>
      </Link>
      {ITEMS.map((item) => (
        <Link key={item.href} href={item.href} aria-current={isActive(pathname, item.href, item.aussi) ? "page" : undefined}>
          <Picto nom={item.picto} />
          <span>{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
