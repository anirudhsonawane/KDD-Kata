import type { ButtonHTMLAttributes } from "react";

import "./Button.css";

export type ButtonVariant = "primary" | "secondary" | "danger";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
}

export function Button({
  children,
  variant = "primary",
  loading = false,
  disabled = false,
  type = "button",
  className = "",
  ...props
}: ButtonProps) {
  const classes = ["ticketly-button", className].filter(Boolean).join(" ");

  return (
    <button
      {...props}
      type={type}
      className={classes}
      data-variant={variant}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading && (
        <span className="ticketly-button__spinner" aria-hidden="true" />
      )}

      <span className="ticketly-button__content">{children}</span>
    </button>
  );
}
