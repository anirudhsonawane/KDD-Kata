import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";

import type { Event } from "../../types/event.types";

import {
  formatCurrency,
  formatEventDate,
  formatTicketCount,
} from "../../utils/formatters";

import { Button } from "../ui/Button";

import { StatusBadge } from "../ui/StatusBadge";

import type { TicketlyStatus } from "../ui/StatusBadge";

import { EventArtwork } from "./EventArtwork";

import "./EventCard.css";

const LOW_INVENTORY_THRESHOLD = 10;

function getAvailabilityStatus(availableSeats: number): TicketlyStatus {
  if (availableSeats <= 0) {
    return "sold-out";
  }

  if (availableSeats < LOW_INVENTORY_THRESHOLD) {
    return "low-inventory";
  }

  return "available";
}

export interface EventCardProps {
  event: Event;
  onView: (eventId: string) => void;
  className?: string;
}

export function EventCard({ event, onView, className = "" }: EventCardProps) {
  const availabilityStatus = getAvailabilityStatus(event.availableSeats);

  const classes = ["ticketly-event-card", className].filter(Boolean).join(" ");

  return (
    <article className={classes}>
      <div className="ticketly-event-card__artwork">
        <EventArtwork category={event.category} />

        <span className="ticketly-event-card__category">{event.category}</span>
      </div>

      <div className="ticketly-event-card__body">
        <div className="ticketly-event-card__date">
          <CalendarDays size={15} aria-hidden="true" />

          <time dateTime={event.startsAt} data-testid="event-date">
            {formatEventDate(event.startsAt)}
          </time>
        </div>

        <h3 className="ticketly-event-card__title">{event.name}</h3>

        <div className="ticketly-event-card__venue">
          <MapPin size={16} aria-hidden="true" />

          <span>{event.venue}</span>
        </div>

        <div className="ticketly-event-card__divider" />

        <div className="ticketly-event-card__summary">
          <div className="ticketly-event-card__pricing">
            <span className="ticketly-event-card__price-label">Per ticket</span>

            <strong className="ticketly-event-card__price">
              {formatCurrency(event.ticketPricePaise)}
            </strong>
          </div>

          <div className="ticketly-event-card__inventory">
            <StatusBadge status={availabilityStatus} />

            <span className="ticketly-event-card__seats">
              {formatTicketCount(event.availableSeats)}
            </span>
          </div>
        </div>

        <Button
          variant="primary"
          className="ticketly-event-card__action"
          onClick={() => onView(event.id)}
          aria-label={`View event: ${event.name}`}
        >
          View event
          <ArrowUpRight size={17} aria-hidden="true" />
        </Button>
      </div>
    </article>
  );
}
