import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Input } from "./Input";

describe("Input", () => {
  it("renders an accessible label", () => {
    render(<Input label="Full name" />);

    expect(
      screen.getByRole("textbox", {
        name: "Full name",
      }),
    ).toBeInTheDocument();
  });

  it("uses text as the default input type", () => {
    render(<Input label="Full name" />);

    expect(screen.getByLabelText("Full name")).toHaveAttribute("type", "text");
  });

  it("supports email input", () => {
    render(<Input label="Email address" type="email" />);

    expect(screen.getByLabelText("Email address")).toHaveAttribute(
      "type",
      "email",
    );
  });

  it("supports password input", () => {
    render(<Input label="Password" type="password" />);

    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "type",
      "password",
    );
  });

  it("supports number input", () => {
    render(<Input label="Ticket quantity" type="number" min={1} max={10} />);

    const input = screen.getByRole("spinbutton");

    expect(input).toHaveAttribute("min", "1");
    expect(input).toHaveAttribute("max", "10");
  });

  it("supports date input", () => {
    render(<Input label="Event date" type="date" />);

    expect(screen.getByLabelText("Event date")).toHaveAttribute("type", "date");
  });

  it("accepts typed values", async () => {
    const user = userEvent.setup();

    render(<Input label="Full name" />);

    const input = screen.getByLabelText("Full name");

    await user.type(input, "Demo Customer");

    expect(input).toHaveValue("Demo Customer");
  });

  it("calls the change handler", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<Input label="Full name" onChange={onChange} />);

    await user.type(screen.getByLabelText("Full name"), "ABC");

    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it("supports controlled values", () => {
    render(
      <Input label="Full name" value="Demo Customer" onChange={vi.fn()} />,
    );

    expect(screen.getByLabelText("Full name")).toHaveValue("Demo Customer");
  });

  it("supports required inputs", () => {
    render(<Input label="Email address" required />);

    expect(screen.getByRole("textbox")).toBeRequired();
  });

  it("prevents interaction when disabled", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<Input label="Full name" disabled onChange={onChange} />);

    const input = screen.getByLabelText("Full name");

    expect(input).toBeDisabled();

    await user.type(input, "ABC");

    expect(onChange).not.toHaveBeenCalled();
  });

  it("renders accessible helper text", () => {
    render(<Input label="Password" helperText="Use a strong password." />);

    expect(screen.getByLabelText("Password")).toHaveAccessibleDescription(
      "Use a strong password.",
    );
  });

  it("renders an accessible validation error", () => {
    render(
      <Input label="Email address" error="Enter a valid email address." />,
    );

    const input = screen.getByLabelText("Email address");

    expect(input).toHaveAttribute("aria-invalid", "true");

    expect(input).toHaveAccessibleDescription("Enter a valid email address.");

    expect(screen.getByText("Enter a valid email address.")).toBeVisible();
  });

  it("does not mark a valid input as invalid", () => {
    render(<Input label="Full name" />);

    expect(screen.getByRole("textbox")).not.toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("preserves caller-provided identifiers", () => {
    render(<Input id="customer-name" name="name" label="Full name" />);

    const input = screen.getByLabelText("Full name");

    expect(input).toHaveAttribute("id", "customer-name");

    expect(input).toHaveAttribute("name", "name");
  });

  it("preserves custom class names", () => {
    render(<Input label="Full name" className="custom-input" />);

    expect(screen.getByRole("textbox")).toHaveClass("custom-input");
  });
});
