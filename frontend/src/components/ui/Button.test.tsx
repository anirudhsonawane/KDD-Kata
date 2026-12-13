import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Button } from "./Button";

describe("Button", () => {
  it("renders its accessible label", () => {
    render(<Button>Book tickets</Button>);

    expect(
      screen.getByRole("button", {
        name: "Book tickets",
      }),
    ).toBeInTheDocument();
  });

  it("uses button as its default type", () => {
    render(<Button>Continue</Button>);

    expect(screen.getByRole("button")).toHaveAttribute("type", "button");
  });

  it("supports the submit button type", () => {
    render(<Button type="submit">Sign in</Button>);

    expect(screen.getByRole("button")).toHaveAttribute("type", "submit");
  });

  it("calls the click handler when activated", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<Button onClick={onClick}>Book tickets</Button>);

    await user.click(screen.getByRole("button"));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("prevents interaction when disabled", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <Button disabled onClick={onClick}>
        Sold out
      </Button>,
    );

    const button = screen.getByRole("button");

    expect(button).toBeDisabled();

    await user.click(button);

    expect(onClick).not.toHaveBeenCalled();
  });

  it("uses the primary variant by default", () => {
    render(<Button>Book tickets</Button>);

    expect(screen.getByRole("button")).toHaveAttribute(
      "data-variant",
      "primary",
    );
  });

  it("supports the secondary variant", () => {
    render(<Button variant="secondary">View event</Button>);

    expect(screen.getByRole("button")).toHaveAttribute(
      "data-variant",
      "secondary",
    );
  });

  it("supports the destructive variant", () => {
    render(<Button variant="danger">Cancel booking</Button>);

    expect(screen.getByRole("button")).toHaveAttribute(
      "data-variant",
      "danger",
    );
  });

  it("disables interaction while loading", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <Button loading onClick={onClick}>
        Book tickets
      </Button>,
    );

    const button = screen.getByRole("button", {
      name: "Book tickets",
    });

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");

    await user.click(button);

    expect(onClick).not.toHaveBeenCalled();
  });

  it("supports keyboard activation", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<Button onClick={onClick}>Continue</Button>);

    await user.tab();

    expect(screen.getByRole("button")).toHaveFocus();

    await user.keyboard("{Enter}");

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("preserves custom class names", () => {
    render(<Button className="custom-button">Continue</Button>);

    expect(screen.getByRole("button")).toHaveClass("custom-button");
  });
});
