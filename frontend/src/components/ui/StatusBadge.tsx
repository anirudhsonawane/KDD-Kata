import type { HTMLAttributes } from "react";

import "./Feedback.css";

export type TicketlyStatus =
  | "confirmed"
  | "cancelled"
  | "available"
  | "low-inventory"
  | "sold-out";

const statusLabels: Record<TicketlyStatus, string> = {
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  available: "Available",
  "low-inventory": "Few tickets left",
  "sold-out": "Sold out",
};

export interface StatusBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  status: TicketlyStatus;
}

export function StatusBadge({
  status,
  className = "",
  ...props
}: StatusBadgeProps) {
  const classes = ["ticketly-status", className].filter(Boolean).join(" ");

  return (
    <span {...props} className={classes} data-status={status}>
      {statusLabels[status]}
    </span>
  );
}
