import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "min-h-12 w-full min-w-0 rounded-lg border border-arete bg-vitre px-3 py-2 text-base text-craie transition-colors outline-none placeholder:text-craie-3 focus-visible:border-ambre disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-ambre",
        className
      )}
      {...props}
    />
  )
}

export { Input }
