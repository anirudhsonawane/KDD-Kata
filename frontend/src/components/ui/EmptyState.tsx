import type { HTMLAttributes, ReactNode } from "react";

import { Ticket } from "lucide-react";

import "./Feedback.css";

export interface EmptyStateProps extends Omit<
  HTMLAttributes<HTMLElement>,
  "title"
> {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className = "",
  ...props
}: EmptyStateProps) {
  const classes = ["ticketly-empty", className].filter(Boolean).join(" ");

  return (
    <section {...props} className={classes}>
      <div className="ticketly-empty__icon" aria-hidden="true">
        {icon ?? <Ticket size={30} strokeWidth={2} />}
      </div>

      <h2 className="ticketly-empty__title">{title}</h2>

      {description && (
        <p className="ticketly-empty__description">{description}</p>
      )}

      {action != null && <div className="ticketly-empty__action">{action}</div>}
    </section>
  );
}
