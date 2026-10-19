"use client";

import { useEffect } from "react";

// Pastille d'icone d'app = nb de quetes du jour non faites (progression, AUCUNE donnee de
// sante). Amelioration progressive : no-op si l'API Badging n'existe pas (iOS Safari, desktop).
type BadgeNavigator = Navigator & {
  setAppBadge?: (count?: number) => Promise<void>;
  clearAppBadge?: () => Promise<void>;
};

export function AppBadge({ pending }: { pending: number }) {
  useEffect(() => {
    const nav = navigator as BadgeNavigator;
    if (pending > 0) void nav.setAppBadge?.(pending);
    else void nav.clearAppBadge?.();
  }, [pending]);
  return null;
}
