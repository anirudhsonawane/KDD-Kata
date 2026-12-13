import type { HTMLAttributes } from "react";

import "./Feedback.css";

export interface LoadingIndicatorProps extends HTMLAttributes<HTMLDivElement> {
  label?: string;
}

export function LoadingIndicator({
  label = "Loading...",
  className = "",
  ...props
}: LoadingIndicatorProps) {
  const classes = ["ticketly-loading", className].filter(Boolean).join(" ");

  return (
    <div {...props} className={classes} role="status">
      <span className="ticketly-loading__spinner" aria-hidden="true" />

      <span className="ticketly-loading__label">{label}</span>
    </div>
  );
}
