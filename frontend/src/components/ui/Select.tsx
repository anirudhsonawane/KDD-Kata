import type { SelectHTMLAttributes } from "react";

import { FormField } from "./FormField";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  "children"
> {
  label: string;
  options: readonly SelectOption[];
  placeholder?: string;
  helperText?: string;
  error?: string;
}

export function Select({
  id,
  label,
  options,
  placeholder,
  helperText,
  error,
  required = false,
  className = "",
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  ...props
}: SelectProps) {
  const classes = ["ticketly-field__control", "ticketly-select", className]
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
        <select
          {...props}
          {...fieldProps}
          required={required}
          className={classes}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}

          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
        </select>
      )}
    </FormField>
  );
}
