import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="grid place-items-center rounded-xl border border-dashed p-8 text-center">
      <div className="max-w-xs space-y-3">
        {Icon ? (
          <div className="mx-auto grid size-14 place-items-center rounded-full bg-primary/10 ring-1 ring-primary/20">
            <Icon className="size-6 text-primary" aria-hidden />
          </div>
        ) : null}
        <h2 className="text-base font-semibold">{title}</h2>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
        {action ? <div className="pt-1">{action}</div> : null}
      </div>
    </div>
  );
}
