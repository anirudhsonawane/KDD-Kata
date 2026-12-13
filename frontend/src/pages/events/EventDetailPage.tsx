import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  MapPin,
  Ticket,
  CheckCircle2,
} from "lucide-react";

import { useAuth } from "../../auth/auth.context";
import { listEvents, bookTickets } from "../../api/events.api";
import { ApiError } from "../../api/client";

import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { EventArtwork } from "../../components/events/EventArtwork";
import { LoadingIndicator } from "../../components/ui/LoadingIndicator";
import { EmptyState } from "../../components/ui/EmptyState";

import { formatCurrency, formatEventDate } from "../../utils/formatters";

import type { Event } from "../../types/event.types";
import type { Booking } from "../../types/booking.types";

import "./EventPages.css";

const MAX_INTEGER = 2147483647;

function EventDetail({ eventId }: { eventId: string }) {
  const { session, signOut } = useAuth();

  const token = session?.token;

  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);

  const [loadError, setLoadError] = useState<string | null>(null);

  const [bookingError, setBookingError] = useState<string | null>(null);

  const [quantity, setQuantity] = useState("1");

  const [booking, setBooking] = useState(false);
  const [outcomeUncertain, setOutcomeUncertain] = useState(false);

  const [receipt, setReceipt] = useState<Booking | null>(null);

  const [refresh, setRefresh] = useState(0);

  const activeBooking = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!token) {
      return;
    }

    const controller = new AbortController();

    async function loadEvent() {
      try {
        const events = await listEvents(token!, controller.signal);

        if (controller.signal.aborted) {
          return;
        }

        setEvent(events.find((item) => item.id === eventId) ?? null);

        setLoadError(null);
      } catch (cause) {
        if (controller.signal.aborted) {
          return;
        }

        if (cause instanceof ApiError && cause.status === 401) {
          signOut();
          return;
        }

        setLoadError(
          cause instanceof ApiError
            ? cause.message
            : "Unable to load event details.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadEvent();

    return () => controller.abort();
  }, [eventId, token, refresh, signOut]);

  useEffect(() => {
    return () => activeBooking.current?.abort();
  }, []);

  function reloadEvent() {
    setLoading(true);
    setLoadError(null);
    setRefresh((previous) => previous + 1);
  }

  const count = Number(quantity);

  const totalPaise =
    event && Number.isSafeInteger(count) && count > 0
      ? count * event.ticketPricePaise
      : 0;

  const quantityValid =
    /^\d+$/.test(quantity) &&
    Number.isSafeInteger(count) &&
    count > 0 &&
    event !== null &&
    count <= event.availableSeats &&
    Number.isSafeInteger(totalPaise) &&
    totalPaise <= MAX_INTEGER;

  async function handleBooking(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();

    if (
      !token ||
      !event ||
      !quantityValid ||
      loading ||
      loadError ||
      activeBooking.current ||
      outcomeUncertain ||
      receipt
    ) {
      return;
    }

    const controller = new AbortController();

    activeBooking.current = controller;

    setBooking(true);
    setBookingError(null);

    try {
      const result = await bookTickets(
        event.id,
        count,
        token,
        controller.signal,
      );

      if (!controller.signal.aborted) {
        setReceipt(result);
      }
    } catch (cause) {
      if (controller.signal.aborted) {
        return;
      }

      if (cause instanceof ApiError && cause.status === 401) {
        signOut();
        return;
      }

      const message =
        cause instanceof ApiError
          ? cause.message
          : "Unable to complete your booking.";

      const uncertainResult =
        !(cause instanceof ApiError) ||
        cause.status === 0 ||
        cause.status >= 500 ||
        cause.code === "INVALID_RESPONSE";

      if (uncertainResult) {
        setOutcomeUncertain(true);
      }

      setBookingError(
        uncertainResult
          ? `${message} Check My bookings before submitting again.`
          : message,
      );

      if (cause instanceof ApiError && cause.status === 409) {
        reloadEvent();
      }
    } finally {
      if (activeBooking.current === controller) {
        activeBooking.current = null;
      }

      if (!controller.signal.aborted) {
        setBooking(false);
      }
    }
  }

  return (
    <div className="ticketly-container event-detail-page">
      <Link to="/events" className="events-back-link">
        <ArrowLeft size={18} aria-hidden="true" />
        Back to events
      </Link>

      {receipt ? (
        <section className="booking-receipt">
          <CheckCircle2 size={48} strokeWidth={1.5} aria-hidden="true" />

          <span className="events-eyebrow">TICKETLY / CONFIRMATION</span>

          <h1>Booking confirmed</h1>

          <p>Your reservation has been successfully recorded.</p>

          <dl className="booking-receipt__details">
            <div>
              <dt>Event</dt>
              <dd>{event?.name ?? receipt.eventId}</dd>
            </div>

            <div>
              <dt>Tickets</dt>
              <dd>{receipt.tickets}</dd>
            </div>

            <div>
              <dt>Booking total</dt>
              <dd>{formatCurrency(receipt.totalPricePaise)}</dd>
            </div>

            <div>
              <dt>Status</dt>
              <dd>{receipt.status}</dd>
            </div>

            <div>
              <dt>Booking reference</dt>
              <dd>{receipt.id}</dd>
            </div>
          </dl>

          <Link to="/bookings" className="events-action-link">
            My bookings
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>

          <p className="events-filter__note">
            This is a booking confirmation, not a payment receipt.
          </p>
        </section>
      ) : loading && !event ? (
        <LoadingIndicator />
      ) : loadError ? (
        <div className="events-error" role="alert">
          <p>{loadError}</p>
          <Button onClick={reloadEvent}>Try again</Button>
        </div>
      ) : !event ? (
        <EmptyState
          title="Event unavailable"
          description="This event could not be found among upcoming events."
        />
      ) : (
        <div className="event-detail-grid">
          <section className="event-detail-information">
            <div className="event-detail-artwork">
              <EventArtwork category={event.category} />
            </div>

            <span className="events-eyebrow">
              {event.category} / {event.eventCode}
            </span>

            <h1>{event.name}</h1>

            <div className="event-detail-meta">
              <p>
                <MapPin size={20} aria-hidden="true" />
                {event.venue}
              </p>

              <p>
                <CalendarDays size={20} aria-hidden="true" />

                <time dateTime={event.startsAt}>
                  {formatEventDate(event.startsAt)}
                </time>
              </p>
            </div>
          </section>

          <aside className="booking-panel" aria-labelledby="booking-heading">
            <div className="booking-panel__heading">
              <Ticket size={28} aria-hidden="true" />
              <h2 id="booking-heading">BOOK YOUR TICKETS.</h2>
            </div>

            <div className="booking-panel__price">
              <strong>{formatCurrency(event.ticketPricePaise)}</strong>

              <span>per ticket</span>
            </div>

            <p className="booking-availability" role="status">
              {loading
                ? "Refreshing availability..."
                : event.availableSeats === 0
                  ? "Sold out"
                  : `${event.availableSeats} tickets available`}
            </p>

            <form noValidate onSubmit={handleBooking}>
              <Input
                label="Ticket quantity"
                type="number"
                min={1}
                max={event.availableSeats}
                step={1}
                value={quantity}
                disabled={booking || loading || outcomeUncertain || event.availableSeats === 0}
                onChange={(e) => {
                  setQuantity(e.target.value);
                  setBookingError(null);
                }}
                error={
                  !quantityValid && event.availableSeats > 0
                    ? "Enter a valid quantity within available inventory."
                    : undefined
                }
              />

              <div className="booking-total">
                <span>Estimated total</span>

                <strong>
                  {formatCurrency(
                    Number.isSafeInteger(totalPaise) &&
                      totalPaise <= MAX_INTEGER
                      ? totalPaise
                      : 0,
                  )}
                </strong>
              </div>

              {bookingError && (
                <div className="events-error" role="alert">
                  {bookingError}

                  {outcomeUncertain && (
                    <Link to="/bookings">
                      Check my bookings
                    </Link>
                  )}
                </div>
              )}

              <Button
                type="submit"
                loading={booking}
                disabled={!quantityValid || loading || outcomeUncertain}
                className="booking-submit"
              >
                Book tickets
                <ArrowUpRight size={18} aria-hidden="true" />
              </Button>

              <p className="events-filter__note">
                Availability and the final booking total are verified by the
                server. No payment is collected.
              </p>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}

export function EventDetailPage() {
  const { eventId } = useParams();

  return <EventDetail key={eventId} eventId={eventId ?? ""} />;
}
