"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Picto, type NomPicto } from "@/components/signature/Picto";

// Le rack de navigation (DA § 5) : Séance, Repas et Bilan s'y ajoutent avec leurs phases (3, 4, 5).
const ITEMS: { href: string; label: string; picto: NomPicto }[] = [
  { href: "/", label: "Aujourd'hui", picto: "jour" },
  { href: "/settings", label: "Réglages", picto: "reglages" },
];

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="rack-nav rack-nav--app pb-safe" aria-label="Navigation principale">
      {ITEMS.map((item) => (
        <Link key={item.href} href={item.href} aria-current={isActive(pathname, item.href) ? "page" : undefined}>
          <Picto nom={item.picto} />
          <span>{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
