import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

// Boutons de la DA (§ 5) : le principal est l'inverse neutre, les autres à contour ; la lueur du signal au survol.
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-transparent font-medium transition-[color,background-color,border-color,box-shadow] duration-200 outline-none select-none disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-alerte [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: "bg-inverse text-fond hover:bg-texte hover:shadow-[0_0_0_1px_rgb(198_242_78/0.45),0_0_1.125rem_-0.2rem_rgb(198_242_78/0.4)]",
        outline: "border-contour bg-surface text-texte hover:border-signal/50 hover:shadow-[0_0_1rem_-0.35rem_rgb(198_242_78/0.35)]",
        secondary: "border-filet bg-surface text-texte hover:bg-surface-haute",
        ghost: "text-texte-2 hover:bg-surface hover:text-texte",
        destructive: "border-alerte/50 bg-transparent text-alerte hover:bg-alerte/10",
        link: "text-texte underline underline-offset-4 decoration-texte-3 hover:decoration-signal",
      },
      size: {
        default: "min-h-11 px-4",
        xs: "min-h-8 px-2 text-xs",
        sm: "min-h-10 px-3 text-sm",
        lg: "min-h-12 px-5 text-base",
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
