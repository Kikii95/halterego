import type { ReactNode } from "react";
import { Dumbbell } from "lucide-react";
import { APP } from "@/core/constants";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <Dumbbell className="size-10 text-primary" aria-hidden />
          <h1 className="font-heading text-4xl font-bold">{APP.NAME}</h1>
          <p className="text-muted-foreground">{APP.TAGLINE}</p>
        </div>
        {children}
      </div>
    </main>
  );
}
