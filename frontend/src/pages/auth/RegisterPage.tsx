import { useState } from "react";
import type { FormEvent } from "react";

import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";

import { register } from "../../api/auth.api";
import { useAuthSubmit } from "../../auth/useAuthSubmit";

import {
  validateRegistration,
  type RegistrationErrors,
} from "../../utils/auth.validation";

import type {
  AuthSession,
  RegistrationFormValues,
} from "../../types/auth.types";

import { AuthFrame } from "./AuthFrame";
import { PasswordField } from "./PasswordField";

interface RegisterPageProps {
  onAuthenticated: (session: AuthSession) => void;
}

export function RegisterPage({ onAuthenticated }: RegisterPageProps) {
  const [values, setValues] = useState<RegistrationFormValues>({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState<RegistrationErrors>({});

  const { loading, error, clearError, submit } = useAuthSubmit();

  function update(field: keyof RegistrationFormValues, value: string) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: undefined,
      ...(field === "password" ? { confirmPassword: undefined } : {}),
    }));

    clearError();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) {
      return;
    }

    clearError();

    const validationErrors = validateRegistration(values);

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    void submit(
      (signal) =>
        register(
          {
            name: values.name.trim(),
            email: values.email.trim().toLowerCase(),
            password: values.password,
          },
          signal,
        ),
      onAuthenticated,
    );
  }

  return (
    <AuthFrame
      index="02"
      title="LET'S GET IN."
      description="Your ticket to more living."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error && (
          <div className="auth-error" role="alert">
            <strong>Unable to create account.</strong>
            <p>{error}</p>
          </div>
        )}

        <Input
          label="Full name"
          name="name"
          autoComplete="name"
          placeholder="Your full name"
          value={values.name}
          error={errors.name}
          disabled={loading}
          required
          onChange={(event) => update("name", event.target.value)}
        />

        <Input
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={values.email}
          error={errors.email}
          disabled={loading}
          required
          onChange={(event) => update("email", event.target.value)}
        />

        <PasswordField
          label="Password"
          name="password"
          value={values.password}
          error={errors.password}
          disabled={loading}
          autoComplete="new-password"
          onChange={(value) => update("password", value)}
        />

        <p className="auth-password-hint">
          Use at least 8 characters, up to 72 UTF-8 bytes.
        </p>

        <PasswordField
          label="Confirm password"
          name="confirmPassword"
          value={values.confirmPassword}
          error={errors.confirmPassword}
          disabled={loading}
          autoComplete="new-password"
          onChange={(value) => update("confirmPassword", value)}
        />

        <Button
          type="submit"
          variant="primary"
          loading={loading}
          className="auth-submit"
        >
          Create account
          <ArrowUpRight size={18} aria-hidden="true" />
        </Button>
      </form>

      <div className="auth-switch">
        <span>Already have an account?</span>
        <Link to="/login">Sign in</Link>
      </div>
    </AuthFrame>
  );
}
