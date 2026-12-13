import { useEffect, useRef, useState } from "react";

import { Link } from "react-router-dom";

import { ArrowUpRight, RefreshCw } from "lucide-react";

import { useAuth } from "../../auth/auth.context";

import { listBookings, cancelBooking } from "../../api/bookings.api";

import { listEvents } from "../../api/events.api";
import { ApiError } from "../../api/client";

import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { LoadingIndicator } from "../../components/ui/LoadingIndicator";

import { BookingCard } from "./BookingCard";

import type { Booking, BookingStatus } from "../../types/booking.types";

import type { Event } from "../../types/event.types";

import "./Bookings.css";

type BookingFilter = "ALL" | BookingStatus;

const filters: {
  value: BookingFilter;
  label: string;
}[] = [
  { value: "ALL", label: "All bookings" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "CANCELLED", label: "Cancelled" },
];

export function BookingsPage() {
  const { session, signOut } = useAuth();

  const token = session?.token;

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [events, setEvents] = useState<Event[]>([]);

  const [filter, setFilter] = useState<BookingFilter>("ALL");

  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);

  const [loadError, setLoadError] = useState<string | null>(null);

  const [actionError, setActionError] = useState<string | null>(null);

  const [success, setSuccess] = useState<string | null>(null);

  const [confirmationId, setConfirmationId] = useState<string | null>(null);

  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const [requiresRefresh, setRequiresRefresh] = useState(false);

  const activeCancellation = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!token) {
      return;
    }

    const controller = new AbortController();

    async function loadHistory() {
      try {
        const result = await listBookings(token!, controller.signal);

        if (!controller.signal.aborted) {
          setBookings(result);
          setLoadError(null);
          setRequiresRefresh(false);
        }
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
            : "Unable to load your booking history.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    async function loadEventMetadata() {
      try {
        const result = await listEvents(token!, controller.signal);

        if (!controller.signal.aborted) {
          setEvents(result);
        }
      } catch (cause) {
        if (controller.signal.aborted) {
          return;
        }

        if (cause instanceof ApiError && cause.status === 401) {
          signOut();
          return;
        }

        // Event metadata is optional.
        // Never hide valid booking records because
        // the associated event is unavailable.
      }
    }

    void loadHistory();
    void loadEventMetadata();

    return () => controller.abort();
  }, [token, refresh, signOut]);

  useEffect(() => {
    return () => {
      activeCancellation.current?.abort();
    };
  }, []);

  const confirmedCount = bookings.filter(
    (booking) => booking.status === "CONFIRMED",
  ).length;

  const cancelledCount = bookings.filter(
    (booking) => booking.status === "CANCELLED",
  ).length;

  const visibleBookings =
    filter === "ALL"
      ? bookings
      : bookings.filter((booking) => booking.status === filter);

  function refreshHistory() {
    if (activeCancellation.current) {
      return;
    }

    setLoading(true);
    setLoadError(null);
    setActionError(null);
    setSuccess(null);
    setConfirmationId(null);
    setRefresh((previous) => previous + 1);
  }

  function requestCancellation(id: string) {
    if (loading || requiresRefresh || activeCancellation.current) {
      return;
    }

    setActionError(null);
    setSuccess(null);
    setConfirmationId(id);
  }

  async function confirmCancellation(id: string) {
    if (
      !token ||
      loading ||
      requiresRefresh ||
      activeCancellation.current ||
      confirmationId !== id
    ) {
      return;
    }

    const target = bookings.find((booking) => booking.id === id);

    if (!target || target.status !== "CONFIRMED") {
      return;
    }

    const controller = new AbortController();

    activeCancellation.current = controller;

    setCancellingId(id);
    setActionError(null);
    setSuccess(null);

    try {
      const result = await cancelBooking(id, token, controller.signal);

      if (!controller.signal.aborted) {
        setBookings((previous) =>
          previous.map((booking) => (booking.id === id ? result : booking)),
        );

        setSuccess("Booking cancelled successfully.");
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
          : "Unable to cancel your booking.";

      const uncertainOutcome =
        !(cause instanceof ApiError) ||
        cause.status === 0 ||
        cause.status >= 500 ||
        cause.code === "INVALID_RESPONSE" ||
        cause.code === "BOOKING_ALREADY_CANCELLED";

      if (uncertainOutcome) {
        setRequiresRefresh(true);

        setActionError(
          `${message} Refresh your booking history before trying again.`,
        );
      } else {
        setActionError(message);
      }
    } finally {
      if (activeCancellation.current === controller) {
        activeCancellation.current = null;
      }

      if (!controller.signal.aborted) {
        setCancellingId(null);
        setConfirmationId(null);
      }
    }
  }

  return (
    <div className="ticketly-container bookings-page">
      <header className="bookings-heading">
        <div>
          <span className="bookings-eyebrow">TICKETLY / YOUR EXPERIENCES</span>

          <h1>My bookings</h1>

          <p>
            Good times start here. Manage your reservations and keep track of
            your experiences.
          </p>
        </div>

        <Link to="/events" className="bookings-discover">
          Explore events
          <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </header>

      <section className="bookings-stats" aria-label="Booking summary">
        <div className="bookings-stat">
          <strong>{bookings.length}</strong>
          <span>Total bookings</span>
        </div>

        <div className="bookings-stat bookings-stat--accent">
          <strong>{confirmedCount}</strong>
          <span>Confirmed</span>
        </div>

        <div className="bookings-stat">
          <strong>{cancelledCount}</strong>
          <span>Cancelled</span>
        </div>
      </section>

      <div className="bookings-toolbar">
        <div
          className="bookings-filters"
          role="group"
          aria-label="Filter bookings"
        >
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={filter === item.value}
              disabled={cancellingId !== null}
              onClick={() => {
                setFilter(item.value);
                setConfirmationId(null);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <Button
          variant="secondary"
          disabled={loading || cancellingId !== null}
          onClick={refreshHistory}
        >
          <RefreshCw size={16} aria-hidden="true" />
          Refresh bookings
        </Button>
      </div>

      {actionError && (
        <div className="bookings-error" role="alert">
          {actionError}
        </div>
      )}

      {success && (
        <div className="bookings-success" role="status">
          {success}
        </div>
      )}

      <section
        className="bookings-results"
        aria-label="Booking history"
        aria-busy={loading}
      >
        {loading ? (
          <LoadingIndicator />
        ) : loadError ? (
          <div className="bookings-error" role="alert">
            <p>{loadError}</p>

            <Button onClick={refreshHistory}>Try again</Button>
          </div>
        ) : visibleBookings.length === 0 ? (
          <EmptyState
            title={
              bookings.length === 0 ? "No bookings yet" : "No matching bookings"
            }
            description={
              bookings.length === 0
                ? "Discover events and book your next experience."
                : "Choose another filter to view your bookings."
            }
            action={
              bookings.length === 0 ? (
                <Link to="/events" className="bookings-discover">
                  Explore events
                </Link>
              ) : (
                <Button onClick={() => setFilter("ALL")}>
                  Show all bookings
                </Button>
              )
            }
          />
        ) : (
          <div className="bookings-list">
            {visibleBookings.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                event={events.find((event) => event.id === booking.eventId)}
                confirmationOpen={confirmationId === booking.id}
                cancelling={cancellingId === booking.id}
                actionsDisabled={cancellingId !== null || requiresRefresh}
                onCancelRequest={() => requestCancellation(booking.id)}
                onDismiss={() => setConfirmationId(null)}
                onConfirm={() => void confirmCancellation(booking.id)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
