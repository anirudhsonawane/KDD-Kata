import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("Frontend environment", () => {
  it("renders a React component successfully", () => {
    render(<h1>Ticketly</h1>);

    expect(
      screen.getByRole("heading", { name: "Ticketly" }),
    ).toBeInTheDocument();
  });
});
