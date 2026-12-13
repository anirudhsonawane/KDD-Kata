import { useId } from "react";
import type { AriaAttributes, ReactNode } from "react";

import "./FormField.css";

interface FieldControlProps {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: AriaAttributes["aria-invalid"];
}

interface FormFieldProps {
  id?: string;
  label: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  describedBy?: string;
  invalid?: AriaAttributes["aria-invalid"];
  children: (props: FieldControlProps) => ReactNode;
}

export function FormField({
  id,
  label,
  required = false,
  helperText,
  error,
  describedBy,
  invalid,
  children,
}: FormFieldProps) {
  const generatedId = useId();

  const fieldId = id ?? generatedId;
  const helperId = `${fieldId}-helper`;
  const errorId = `${fieldId}-error`;

  const descriptionIds = [
    describedBy,
    helperText ? helperId : undefined,
    error ? errorId : undefined,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="ticketly-field">
      <label className="ticketly-field__label" htmlFor={fieldId}>
        {label}

        {required && (
          <span className="ticketly-field__required" aria-hidden="true">
            {" *"}
          </span>
        )}
      </label>

      {children({
        id: fieldId,
        "aria-describedby": descriptionIds || undefined,
        "aria-invalid": error ? true : invalid,
      })}

      {helperText && (
        <p id={helperId} className="ticketly-field__helper">
          {helperText}
        </p>
      )}

      {error && (
        <p id={errorId} className="ticketly-field__error">
          {error}
        </p>
      )}
    </div>
  );
}
