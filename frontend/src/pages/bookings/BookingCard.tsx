import { ArrowUpRight, CalendarDays, MapPin, Ticket } from "lucide-react";

import { Link } from "react-router-dom";

import { Button } from "../../components/ui/Button";
import { StatusBadge } from "../../components/ui/StatusBadge";

import { formatCurrency, formatEventDate } from "../../utils/formatters";

import type { Booking } from "../../types/booking.types";
import type { Event } from "../../types/event.types";

interface BookingCardProps {
  booking: Booking;
  event?: Event;
  confirmationOpen: boolean;
  cancelling: boolean;
  actionsDisabled: boolean;
  onCancelRequest: () => void;
  onDismiss: () => void;
  onConfirm: () => void;
}

export function BookingCard({
  booking,
  event,
  confirmationOpen,
  cancelling,
  actionsDisabled,
  onCancelRequest,
  onDismiss,
  onConfirm,
}: BookingCardProps) {
  const isCancelled = booking.status === "CANCELLED";

  return (
    <article className="booking-card" aria-label={`Booking ${booking.id}`}>
      <div className="booking-card__header">
        <div className="booking-card__icon">
          <Ticket size={32} aria-hidden="true" />
        </div>

        <div className="booking-card__identity">
          <span className="booking-card__category">
            {event?.category ?? "Ticket booking"}
          </span>

          <h2>{event?.name ?? "Event details unavailable"}</h2>

          {event && (
            <div className="booking-card__event-meta">
              <span>
                <MapPin size={15} aria-hidden="true" />
                {event.venue}
              </span>

              <span>
                <CalendarDays size={15} aria-hidden="true" />

                <time dateTime={event.startsAt}>
                  {formatEventDate(event.startsAt)}
                </time>
              </span>
            </div>
          )}
        </div>

        <StatusBadge status={isCancelled ? "cancelled" : "confirmed"} />
      </div>

      <dl className="booking-card__details">
        <div>
          <dt>Tickets</dt>
          <dd>{booking.tickets}</dd>
        </div>

        <div>
          <dt>Original booking total</dt>

          <dd className="booking-card__price">
            {formatCurrency(booking.totalPricePaise)}
          </dd>
        </div>

        <div>
          <dt>Booked on</dt>

          <dd>
            <time dateTime={booking.bookedAt}>
              {formatEventDate(booking.bookedAt)}
            </time>
          </dd>
        </div>
      </dl>

      <div className="booking-card__reference">
        <span>Booking reference</span>
        <code>{booking.id}</code>
      </div>

      {!event && (
        <p className="booking-card__note">
          This event may no longer be listed among upcoming events. Your
          original booking record is preserved.
        </p>
      )}

      <div className="booking-card__actions">
        {event && (
          <Link to={`/events/${event.id}`} className="booking-card__event-link">
            View event
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        )}

        {!isCancelled && !confirmationOpen && (
          <Button
            type="button"
            variant="danger"
            disabled={actionsDisabled}
            onClick={onCancelRequest}
          >
            Cancel booking
          </Button>
        )}

        {isCancelled && (
          <p className="booking-card__note">This booking has been cancelled.</p>
        )}
      </div>

      {confirmationOpen && !isCancelled && (
        <section
          className="booking-cancellation"
          role="group"
          aria-label="Confirm booking cancellation"
        >
          <h3>Cancel this booking?</h3>

          <p>
            Your reservation for {booking.tickets}{" "}
            {booking.tickets === 1 ? "ticket" : "tickets"} will be cancelled if
            eligible. This action cannot be undone.
          </p>

          <p>
            Cancellation restores ticket inventory. No financial refund is
            processed.
          </p>

          <div className="booking-cancellation__actions">
            <Button
              type="button"
              variant="danger"
              loading={cancelling}
              disabled={actionsDisabled && !cancelling}
              onClick={onConfirm}
            >
              Confirm cancellation
            </Button>

            <Button
              type="button"
              variant="secondary"
              disabled={actionsDisabled}
              onClick={onDismiss}
            >
              Keep booking
            </Button>
          </div>
        </section>
      )}
    </article>
  );
}
