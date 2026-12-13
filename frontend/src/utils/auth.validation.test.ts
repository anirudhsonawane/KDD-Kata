import { describe, expect, it } from "vitest";

import { validateLogin, validateRegistration } from "./auth.validation";

const validLogin = {
  email: "customer@example.test",
  password: "secure-password-123",
};

const validRegistration = {
  name: "Demo Customer",
  ...validLogin,
  confirmPassword: validLogin.password,
};

describe("Login validation", () => {
  it("accepts valid login credentials", () => {
    expect(validateLogin(validLogin)).toEqual({});
  });

  it("rejects an empty email address", () => {
    const errors = validateLogin({
      ...validLogin,
      email: "",
    });

    expect(errors.email).toBeTruthy();
  });

  it("rejects an invalid email address", () => {
    const errors = validateLogin({
      ...validLogin,
      email: "invalid-email",
    });

    expect(errors.email).toBeTruthy();
  });

  it("rejects email addresses exceeding 254 characters", () => {
    const errors = validateLogin({
      ...validLogin,
      email: `${"a".repeat(250)}@example.test`,
    });

    expect(errors.email).toBeTruthy();
  });

  it("accepts email addresses with surrounding whitespace", () => {
    expect(
      validateLogin({
        ...validLogin,
        email: "  CUSTOMER@example.test  ",
      }),
    ).toEqual({});
  });

  it("rejects an empty password", () => {
    const errors = validateLogin({
      ...validLogin,
      password: "",
    });

    expect(errors.password).toBeTruthy();
  });

  it("accepts a non-empty password shorter than eight characters", () => {
    expect(
      validateLogin({
        ...validLogin,
        password: "abc",
      }),
    ).toEqual({});
  });

  it("accepts a password containing exactly 72 UTF-8 bytes", () => {
    expect(
      validateLogin({
        ...validLogin,
        password: "a".repeat(72),
      }),
    ).toEqual({});
  });

  it("rejects passwords exceeding 72 UTF-8 bytes", () => {
    const errors = validateLogin({
      ...validLogin,
      password: "a".repeat(73),
    });

    expect(errors.password).toBeTruthy();
  });

  it("validates UTF-8 bytes instead of character count", () => {
    const errors = validateLogin({
      ...validLogin,
      password: "😀".repeat(19),
    });

    expect(errors.password).toBeTruthy();
  });
});

describe("Registration validation", () => {
  it("accepts valid registration details", () => {
    expect(validateRegistration(validRegistration)).toEqual({});
  });

  it("rejects an empty name", () => {
    const errors = validateRegistration({
      ...validRegistration,
      name: "",
    });

    expect(errors.name).toBeTruthy();
  });

  it("rejects a whitespace-only name", () => {
    const errors = validateRegistration({
      ...validRegistration,
      name: "   ",
    });

    expect(errors.name).toBeTruthy();
  });

  it("accepts a name containing exactly 100 characters", () => {
    expect(
      validateRegistration({
        ...validRegistration,
        name: "a".repeat(100),
      }),
    ).toEqual({});
  });

  it("rejects names exceeding 100 characters", () => {
    const errors = validateRegistration({
      ...validRegistration,
      name: "a".repeat(101),
    });

    expect(errors.name).toBeTruthy();
  });

  it("rejects invalid email addresses", () => {
    const errors = validateRegistration({
      ...validRegistration,
      email: "invalid-email",
    });

    expect(errors.email).toBeTruthy();
  });

  it("rejects passwords shorter than eight characters", () => {
    const errors = validateRegistration({
      ...validRegistration,
      password: "abc1234",
      confirmPassword: "abc1234",
    });

    expect(errors.password).toBeTruthy();
  });

  it("accepts passwords containing exactly eight characters", () => {
    expect(
      validateRegistration({
        ...validRegistration,
        password: "abc12345",
        confirmPassword: "abc12345",
      }),
    ).toEqual({});
  });

  it("rejects passwords exceeding the bcrypt byte limit", () => {
    const password = "😀".repeat(19);

    const errors = validateRegistration({
      ...validRegistration,
      password,
      confirmPassword: password,
    });

    expect(errors.password).toBeTruthy();
  });

  it("rejects an empty confirmation password", () => {
    const errors = validateRegistration({
      ...validRegistration,
      confirmPassword: "",
    });

    expect(errors.confirmPassword).toBeTruthy();
  });

  it("rejects mismatched passwords", () => {
    const errors = validateRegistration({
      ...validRegistration,
      confirmPassword: "different-password",
    });

    expect(errors.confirmPassword).toBeTruthy();
  });

  it("does not trim passwords before comparing them", () => {
    const errors = validateRegistration({
      ...validRegistration,
      password: "secure-password ",
      confirmPassword: "secure-password",
    });

    expect(errors.confirmPassword).toBeTruthy();
  });

  it("returns all invalid field errors together", () => {
    const errors = validateRegistration({
      name: "",
      email: "invalid-email",
      password: "123",
      confirmPassword: "",
    });

    expect(errors).toHaveProperty("name");
    expect(errors).toHaveProperty("email");
    expect(errors).toHaveProperty("password");
    expect(errors).toHaveProperty("confirmPassword");
  });
});
