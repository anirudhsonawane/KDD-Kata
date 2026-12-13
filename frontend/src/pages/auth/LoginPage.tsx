import { useState } from "react";
import type { FormEvent } from "react";

import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";

import { login } from "../../api/auth.api";
import { useAuthSubmit } from "../../auth/useAuthSubmit";

import { validateLogin, type LoginErrors } from "../../utils/auth.validation";

import type { AuthSession, LoginCredentials } from "../../types/auth.types";

import { AuthFrame } from "./AuthFrame";
import { PasswordField } from "./PasswordField";

interface LoginPageProps {
  onAuthenticated: (session: AuthSession) => void;
}

export function LoginPage({ onAuthenticated }: LoginPageProps) {
  const [values, setValues] = useState<LoginCredentials>({
    email: "",
    password: "",
  });

  const [errors, setErrors] = useState<LoginErrors>({});

  const { loading, error, clearError, submit } = useAuthSubmit();

  function update(field: keyof LoginCredentials, value: string) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: undefined,
    }));

    clearError();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) {
      return;
    }

    clearError();

    const validationErrors = validateLogin(values);

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    void submit(
      (signal) =>
        login(
          {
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
      index="01"
      title="WELCOME BACK."
      description="Your next experience awaits."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error && (
          <div className="auth-error" role="alert">
            <strong>Unable to sign in.</strong>
            <p>{error}</p>
          </div>
        )}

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
          autoComplete="current-password"
          onChange={(value) => update("password", value)}
        />

        <Button
          type="submit"
          variant="primary"
          loading={loading}
          className="auth-submit"
        >
          Sign in
          <ArrowUpRight size={18} aria-hidden="true" />
        </Button>
      </form>

      <div className="auth-switch">
        <span>New to Ticketly?</span>
        <Link to="/register">Create an account</Link>
      </div>
    </AuthFrame>
  );
}
