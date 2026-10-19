"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

// Les onglets Seance, Repas et Bilan arrivent avec leurs phases (3, 4, 5).
const ITEMS = [
  { href: "/", label: "Aujourd'hui", icon: House },
  { href: "/settings", label: "Réglages", icon: Settings },
];

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="sticky bottom-0 z-40 border-t bg-background/90 backdrop-blur-md pb-safe" aria-label="Navigation principale">
      <div className="mx-auto flex max-w-2xl items-center px-2">
        {ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-touch flex-1 flex-col items-center justify-center gap-0.5 text-[13px] transition-colors",
                active ? "text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <item.icon className="size-6" aria-hidden />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
