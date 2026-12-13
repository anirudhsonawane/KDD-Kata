const wholeRupeeFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const fractionalRupeeFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const eventDateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

const eventTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Kolkata",
});

export function formatCurrency(amountPaise: number): string {
  const amountRupees = amountPaise / 100;

  const formatter =
    amountPaise % 100 === 0 ? wholeRupeeFormatter : fractionalRupeeFormatter;

  return formatter.format(amountRupees);
}

export function formatEventDate(startsAt: string): string {
  const date = new Date(startsAt);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return [
    eventDateFormatter.format(date),
    eventTimeFormatter.format(date),
    "IST",
  ].join(" · ");
}

export function formatTicketCount(availableSeats: number): string {
  const quantity = availableSeats.toLocaleString("en-IN");

  const label = availableSeats === 1 ? "ticket" : "tickets";

  return `${quantity} ${label} left`;
}
