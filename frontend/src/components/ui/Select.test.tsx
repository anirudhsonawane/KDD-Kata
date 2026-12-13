import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Select } from "./Select";

const categories = [
  { value: "music", label: "Music" },
  { value: "technology", label: "Technology" },
  { value: "comedy", label: "Comedy" },
];

describe("Select", () => {
  it("renders an accessible label", () => {
    render(<Select label="Category" options={categories} />);

    expect(
      screen.getByRole("combobox", {
        name: "Category",
      }),
    ).toBeInTheDocument();
  });

  it("renders the provided options", () => {
    render(<Select label="Category" options={categories} />);

    expect(screen.getAllByRole("option")).toHaveLength(3);

    expect(screen.getByRole("option", { name: "Music" })).toBeInTheDocument();
  });

  it("supports a placeholder option", () => {
    render(
      <Select
        label="Category"
        options={categories}
        placeholder="Select a category"
        defaultValue=""
      />,
    );

    expect(screen.getByRole("combobox")).toHaveValue("");

    expect(
      screen.getByRole("option", {
        name: "Select a category",
      }),
    ).toHaveValue("");
  });

  it("allows users to select an option", async () => {
    const user = userEvent.setup();

    render(<Select label="Category" options={categories} />);

    const select = screen.getByRole("combobox");

    await user.selectOptions(select, "technology");

    expect(select).toHaveValue("technology");
  });

  it("calls the change handler", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Select label="Category" options={categories} onChange={onChange} />,
    );

    await user.selectOptions(screen.getByRole("combobox"), "comedy");

    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("supports controlled values", () => {
    render(
      <Select
        label="Category"
        options={categories}
        value="technology"
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("combobox")).toHaveValue("technology");
  });

  it("supports required selection", () => {
    render(<Select label="Category" options={categories} required />);

    expect(screen.getByRole("combobox")).toBeRequired();
  });

  it("supports a disabled state", () => {
    render(<Select label="Category" options={categories} disabled />);

    expect(screen.getByRole("combobox")).toBeDisabled();
  });

  it("renders accessible helper text", () => {
    render(
      <Select
        label="Category"
        options={categories}
        helperText="Choose an event category."
      />,
    );

    expect(screen.getByRole("combobox")).toHaveAccessibleDescription(
      "Choose an event category.",
    );
  });

  it("renders accessible validation errors", () => {
    render(
      <Select
        label="Category"
        options={categories}
        error="Category is required."
      />,
    );

    const select = screen.getByRole("combobox");

    expect(select).toHaveAttribute("aria-invalid", "true");

    expect(select).toHaveAccessibleDescription("Category is required.");
  });

  it("supports disabled options", () => {
    render(
      <Select
        label="Category"
        options={[
          ...categories,
          {
            value: "unavailable",
            label: "Unavailable",
            disabled: true,
          },
        ]}
      />,
    );

    expect(
      screen.getByRole("option", {
        name: "Unavailable",
      }),
    ).toBeDisabled();
  });

  it("preserves custom class names", () => {
    render(
      <Select
        label="Category"
        options={categories}
        className="custom-select"
      />,
    );

    expect(screen.getByRole("combobox")).toHaveClass("custom-select");
  });
});
