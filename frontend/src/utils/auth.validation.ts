import type {
  LoginCredentials,
  RegistrationFormValues,
} from "../types/auth.types";

export type LoginErrors = Partial<Record<keyof LoginCredentials, string>>;

export type RegistrationErrors = Partial<
  Record<keyof RegistrationFormValues, string>
>;

const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;
const MAX_PASSWORD_BYTES = 72;
const MIN_REGISTRATION_PASSWORD_LENGTH = 8;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateName(value: string): string | undefined {
  const name = value.trim();

  if (!name) {
    return "Full name is required.";
  }

  if (name.length > MAX_NAME_LENGTH) {
    return "Full name must not exceed 100 characters.";
  }

  return undefined;
}

function validateEmail(value: string): string | undefined {
  const email = value.trim();

  if (!email) {
    return "Email address is required.";
  }

  if (email.length > MAX_EMAIL_LENGTH) {
    return "Email address must not exceed 254 characters.";
  }

  if (!EMAIL_PATTERN.test(email)) {
    return "Enter a valid email address.";
  }

  return undefined;
}

function validatePassword(
  password: string,
  minimumLength: number,
): string | undefined {
  if (!password) {
    return "Password is required.";
  }

  if (password.length < minimumLength) {
    return `Password must contain at least ${minimumLength} characters.`;
  }

  const byteLength = new TextEncoder().encode(password).length;

  if (byteLength > MAX_PASSWORD_BYTES) {
    return "Password must not exceed 72 UTF-8 bytes.";
  }

  return undefined;
}

function validateConfirmation(
  password: string,
  confirmPassword: string,
): string | undefined {
  if (!confirmPassword) {
    return "Confirm your password.";
  }

  if (password !== confirmPassword) {
    return "Passwords do not match.";
  }

  return undefined;
}

export function validateLogin(values: LoginCredentials): LoginErrors {
  const errors: LoginErrors = {};

  const emailError = validateEmail(values.email);

  const passwordError = validatePassword(values.password, 1);

  if (emailError) {
    errors.email = emailError;
  }

  if (passwordError) {
    errors.password = passwordError;
  }

  return errors;
}

export function validateRegistration(
  values: RegistrationFormValues,
): RegistrationErrors {
  const errors: RegistrationErrors = {};

  const nameError = validateName(values.name);

  const emailError = validateEmail(values.email);

  const passwordError = validatePassword(
    values.password,
    MIN_REGISTRATION_PASSWORD_LENGTH,
  );

  const confirmationError = validateConfirmation(
    values.password,
    values.confirmPassword,
  );

  if (nameError) {
    errors.name = nameError;
  }

  if (emailError) {
    errors.email = emailError;
  }

  if (passwordError) {
    errors.password = passwordError;
  }

  if (confirmationError) {
    errors.confirmPassword = confirmationError;
  }

  return errors;
}
