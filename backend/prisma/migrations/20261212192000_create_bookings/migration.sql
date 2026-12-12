CREATE TYPE "BookingStatus" AS ENUM ('CONFIRMED', 'CANCELLED');

CREATE TABLE "bookings" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "tickets" INTEGER NOT NULL,
    "totalPricePaise" INTEGER NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'CONFIRMED',
    "bookedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "bookings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "bookings_tickets_positive" CHECK ("tickets" >= 1),
    CONSTRAINT "bookings_price_nonnegative" CHECK ("totalPricePaise" >= 0)
);

CREATE INDEX "bookings_userId_bookedAt_idx" ON "bookings"("userId", "bookedAt");
CREATE INDEX "bookings_eventId_idx" ON "bookings"("eventId");
CREATE INDEX "events_startsAt_idx" ON "events"("startsAt");
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "events" ADD CONSTRAINT "events_price_nonnegative" CHECK ("ticketPricePaise" >= 0);
ALTER TABLE "events" ADD CONSTRAINT "events_seats_nonnegative" CHECK ("availableSeats" >= 0);
