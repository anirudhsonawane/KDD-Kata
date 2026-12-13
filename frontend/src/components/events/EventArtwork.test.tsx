import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import { EventArtwork } from "./EventArtwork";

describe("EventArtwork", () => {
  it.each([
    ["Music", "music"],
    ["Technology", "technology"],
    ["Comedy", "comedy"],
    ["Arts", "arts"],
    ["Sports", "sports"],
    ["Food", "food"],
  ])("renders the artwork for %s", (category, expectedCategory) => {
    render(<EventArtwork category={category} />);

    expect(screen.getByTestId("event-artwork")).toHaveAttribute(
      "data-category",
      expectedCategory,
    );
  });

  it("normalizes category casing and whitespace", () => {
    render(<EventArtwork category="  MUSIC  " />);

    expect(screen.getByTestId("event-artwork")).toHaveAttribute(
      "data-category",
      "music",
    );
  });

  it("provides fallback artwork for unknown categories", () => {
    render(<EventArtwork category="Education" />);

    expect(screen.getByTestId("event-artwork")).toHaveAttribute(
      "data-category",
      "default",
    );
  });

  it("provides fallback artwork for an empty category", () => {
    render(<EventArtwork category="" />);

    expect(screen.getByTestId("event-artwork")).toHaveAttribute(
      "data-category",
      "default",
    );
  });

  it("marks decorative artwork as hidden from assistive technology", () => {
    render(<EventArtwork category="Music" />);

    expect(screen.getByTestId("event-artwork")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("preserves custom class names", () => {
    render(<EventArtwork category="Music" className="custom-artwork" />);

    expect(screen.getByTestId("event-artwork")).toHaveClass("custom-artwork");
  });
});
