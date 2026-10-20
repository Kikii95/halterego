import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "min-h-11 w-full min-w-0 rounded-lg border border-contour-champ bg-creux px-3 py-2 text-base text-texte transition-[border-color,box-shadow] duration-200 outline-none placeholder:text-texte-3 hover:border-texte-3 focus-visible:border-signal/60 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-alerte",
        className
      )}
      {...props}
    />
  )
}

export { Input }
