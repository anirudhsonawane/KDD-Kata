import type { HTMLAttributes, ReactNode } from "react";

import { CheckCircle2, CircleAlert, TriangleAlert, Info } from "lucide-react";

import "./Feedback.css";

export type AlertVariant = "success" | "error" | "warning" | "info";

const alertIcons = {
  success: CheckCircle2,
  error: CircleAlert,
  warning: TriangleAlert,
  info: Info,
};

export interface AlertProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "title"
> {
  variant?: AlertVariant;
  title?: string;
  children?: ReactNode;
}

export function Alert({
  variant = "info",
  title,
  children,
  className = "",
  ...props
}: AlertProps) {
  const Icon = alertIcons[variant];

  const classes = ["ticketly-alert", className].filter(Boolean).join(" ");

  return (
    <div
      {...props}
      className={classes}
      data-variant={variant}
      role={variant === "error" ? "alert" : "status"}
    >
      <Icon
        className="ticketly-alert__icon"
        size={22}
        strokeWidth={2}
        aria-hidden="true"
      />

      <div className="ticketly-alert__content">
        {title && <p className="ticketly-alert__title">{title}</p>}

        {children != null && (
          <div className="ticketly-alert__message">{children}</div>
        )}
      </div>
    </div>
  );
}
