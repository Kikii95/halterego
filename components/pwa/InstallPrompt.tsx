"use client";

import { useEffect, useState } from "react";
import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "halterego-install-dismissed";

export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (localStorage.getItem(DISMISS_KEY) === "1") return;
    if (window.matchMedia("(display-mode: standalone)").matches) return;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    setDeferred(null);
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    setDeferred(null);
  };

  if (!deferred) return null;

  return (
    <div className="fixed inset-x-3 bottom-3 z-50 flex items-center gap-3 rounded-xl border bg-card/95 p-3 shadow-lg backdrop-blur pb-safe">
      <Picto nom="telecharger" className="size-5 shrink-0" aria-hidden />
      <p className="flex-1 text-sm">Installer HaltèrEgo sur ton écran d&apos;accueil ?</p>
      <Button size="sm" onClick={install} className="min-h-touch">
        Installer
      </Button>
      <button onClick={dismiss} aria-label="Ignorer" className="min-h-touch min-w-touch grid place-items-center">
        <Picto nom="fermer" className="size-4" aria-hidden />
      </button>
    </div>
  );
}
