import { useState } from "react";

import { Eye, EyeOff } from "lucide-react";

import { Input } from "../../components/ui/Input";

interface PasswordFieldProps {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  error?: string;
  disabled?: boolean;
}

export function PasswordField({
  label,
  name,
  value,
  onChange,
  autoComplete,
  error,
  disabled,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  const actionLabel = `${visible ? "Hide" : "Show"} ${label.toLowerCase()}`;

  return (
    <div className="auth-password-field">
      <Input
        label={label}
        name={name}
        type={visible ? "text" : "password"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        error={error}
        disabled={disabled}
        required
      />

      <button
        type="button"
        className="auth-password-toggle"
        aria-label={actionLabel}
        onClick={() => setVisible((previous) => !previous)}
      >
        {visible ? (
          <EyeOff size={16} aria-hidden="true" />
        ) : (
          <Eye size={16} aria-hidden="true" />
        )}

        {actionLabel}
      </button>
    </div>
  );
}
