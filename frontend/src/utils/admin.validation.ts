import type { EventPayload } from "../api/admin.api";
import type { Event } from "../types/event.types";

const MAX_INTEGER = 2147483647;

export interface EventFormValues {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: string;
  availableSeats: string;
}

export const emptyEventForm: EventFormValues = {
  eventCode: "",
  name: "",
  venue: "",
  category: "",
  startsAt: "",
  ticketPrice: "",
  availableSeats: "",
};

function requiredText(value: string, label: string, max: number) {
  const text = value.trim();

  if (!text || text.length > max) {
    throw new Error(`${label} must contain 1–${max} characters.`);
  }

  return text;
}

function parseInteger(value: string, min: number, label: string) {
  if (!/^\d+$/.test(value.trim())) {
    throw new Error(`${label} must be a whole number.`);
  }

  const number = Number(value);

  if (
    !Number.isSafeInteger(number) ||
    number < min ||
    number > MAX_INTEGER
  ) {
    throw new Error(`${label} must be between ${min} and ${MAX_INTEGER}.`);
  }

  return number;
}

function parsePrice(value: string) {
  const text = value.trim();

  if (!/^\d+(\.\d{1,2})?$/.test(text)) {
    throw new Error("Enter a valid non-negative price with up to two decimal places.");
  }

  const [whole, fraction = ""] = text.split(".");
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));

  if (!Number.isSafeInteger(paise) || paise > MAX_INTEGER) {
    throw new Error("Ticket price exceeds the supported range.");
  }

  return paise;
}

export function parseSeatAddition(value: string) {
  return parseInteger(value, 1, "Additional seats");
}

export function toEventPayload(values: EventFormValues): EventPayload {
  const eventCode = requiredText(
    values.eventCode, "Event code", 80,
  ).toUpperCase();

  if (eventCode.length > 80) {
    throw new Error("Event code must not exceed 80 characters.");
  }

  const name = requiredText(values.name, "Event name", 200);
  const venue = requiredText(values.venue, "Venue", 200);
  const category = requiredText(values.category, "Category", 100);

  const date = new Date(values.startsAt);

  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/.test(values.startsAt) ||
    Number.isNaN(date.getTime())
  ) {
    throw new Error("Enter a valid event start date and time.");
  }

  return {
    eventCode,
    name,
    venue,
    category,
    startsAt: date.toISOString(),
    ticketPricePaise: parsePrice(values.ticketPrice),
    availableSeats: parseInteger(
      values.availableSeats, 0, "Available seats",
    ),
  };
}

export function eventToForm(event: Event): EventFormValues {
  const date = new Date(event.startsAt);
  const localDate = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000,
  ).toISOString().slice(0, 23);

  return {
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: localDate,
    ticketPrice: (event.ticketPricePaise / 100).toFixed(2),
    availableSeats: String(event.availableSeats),
  };
}
