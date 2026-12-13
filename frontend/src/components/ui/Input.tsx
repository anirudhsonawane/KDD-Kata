import type { InputHTMLAttributes } from "react";

import { FormField } from "./FormField";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helperText?: string;
  error?: string;
}

export function Input({
  id,
  label,
  helperText,
  error,
  required = false,
  type = "text",
  className = "",
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  ...props
}: InputProps) {
  const classes = ["ticketly-field__control", "ticketly-input", className]
    .filter(Boolean)
    .join(" ");

  return (
    <FormField
      id={id}
      label={label}
      required={required}
      helperText={helperText}
      error={error}
      describedBy={describedBy}
      invalid={invalid}
    >
      {(fieldProps) => (
        <input
          {...props}
          {...fieldProps}
          type={type}
          required={required}
          className={classes}
        />
      )}
    </FormField>
  );
}
