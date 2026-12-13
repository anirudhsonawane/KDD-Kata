import { describe, expect, it } from "vitest";
import {
  toEventPayload,
  parseSeatAddition,
} from "./admin.validation";

const valid = {
  eventCode: " music-01 ",
  name: " Live Music ",
  venue: " Pune ",
  category: " Music ",
  startsAt: "2027-06-15T18:00",
  ticketPrice: "499.50",
  availableSeats: "100",
};

describe("Administrator validation", () => {
  it("normalizes event details and converts rupees to paise", () => {
    const result = toEventPayload(valid);

    expect(result.eventCode).toBe("MUSIC-01");
    expect(result.name).toBe("Live Music");
    expect(result.venue).toBe("Pune");
    expect(result.ticketPricePaise).toBe(49950);
    expect(result.availableSeats).toBe(100);
    expect(result.startsAt).toBe(
      new Date(valid.startsAt).toISOString(),
    );
  });

  it("rejects empty event names", () => {
    expect(() =>
      toEventPayload({ ...valid, name: " " }),
    ).toThrow();
  });

  it("rejects overlong event codes", () => {
    expect(() =>
      toEventPayload({
        ...valid,
        eventCode: "A".repeat(81),
      }),
    ).toThrow();
  });

  it("rejects invalid dates", () => {
    expect(() =>
      toEventPayload({ ...valid, startsAt: "invalid" }),
    ).toThrow();
  });

  it("allows free events and zero available seats", () => {
    const result = toEventPayload({
      ...valid,
      ticketPrice: "0",
      availableSeats: "0",
    });

    expect(result.ticketPricePaise).toBe(0);
    expect(result.availableSeats).toBe(0);
  });

  it("rejects negative prices", () => {
    expect(() =>
      toEventPayload({ ...valid, ticketPrice: "-10" }),
    ).toThrow();
  });

  it("rejects prices with more than two decimal places", () => {
    expect(() =>
      toEventPayload({ ...valid, ticketPrice: "10.123" }),
    ).toThrow();
  });

  it("rejects fractional seat quantities", () => {
    expect(() =>
      toEventPayload({ ...valid, availableSeats: "1.5" }),
    ).toThrow();
  });

  it("rejects inventory outside the database integer range", () => {
    expect(() =>
      toEventPayload({
        ...valid,
        availableSeats: "2147483648",
      }),
    ).toThrow();
  });

  it("accepts positive integer seat additions", () => {
    expect(parseSeatAddition("25")).toBe(25);
  });

  it.each(["0", "-5", "1.5", "", "2147483648"])(
    "rejects invalid seat addition %s",
    (value) => {
      expect(() => parseSeatAddition(value)).toThrow();
    },
  );
});
