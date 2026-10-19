import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export function PageHeader({ title, description, action }: PageHeaderProps) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="space-y-2">
        <h1 className="titre-ecran">{title}</h1>
        {description ? <p className="libelle m-0">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
