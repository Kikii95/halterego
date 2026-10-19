import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

// Boutons de la DA : « valider » (craie sur sol, lettrage d'affichage), « pas » (boîtier usiné), jamais de rouge.
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-transparent font-serre font-semibold transition-colors outline-none select-none disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-ambre [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: "bg-craie font-heading text-lg font-extrabold uppercase tracking-wide text-sol hover:bg-craie-2",
        outline: "bg-boitier text-craie shadow-[var(--arete-usinee)] hover:bg-boitier-haut",
        secondary: "bg-boitier text-craie shadow-[var(--arete-usinee)] hover:bg-boitier-haut",
        ghost: "text-craie-2 hover:bg-boitier hover:text-craie",
        destructive: "border-ambre bg-transparent text-ambre hover:bg-ambre/10",
        link: "text-craie underline underline-offset-4 decoration-craie-3 hover:decoration-craie",
      },
      size: {
        default: "min-h-12 px-4",
        xs: "min-h-8 px-2 text-xs",
        sm: "min-h-11 px-3 text-sm",
        lg: "min-h-14 px-5",
        icon: "size-11",
        "icon-xs": "size-8",
        "icon-sm": "size-10",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
