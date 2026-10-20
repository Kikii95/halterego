"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { Picto } from "@/components/signature/Picto"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: (
          <Picto nom="coche" className="size-5" />
        ),
        info: (
          <Picto nom="info" className="size-5" />
        ),
        warning: (
          <Picto nom="lampeEteinte" className="size-5 text-alerte" />
        ),
        error: (
          <Picto nom="lampeEteinte" className="size-5 text-alerte" />
        ),
        loading: (
          <Picto nom="info" className="size-5 animate-pulse" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
