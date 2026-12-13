import { useEffect, useRef, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  Ticket,
} from "lucide-react";

import { useAuth } from "../../auth/auth.context";

import { listEvents } from "../../api/events.api";
import {
  createEvent,
  updateEvent,
  deleteEvent,
  addSeats,
  type EventPayload,
} from "../../api/admin.api";

import { ApiError } from "../../api/client";

import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { EmptyState } from "../../components/ui/EmptyState";
import { LoadingIndicator } from "../../components/ui/LoadingIndicator";

import { formatCurrency, formatEventDate } from "../../utils/formatters";
import { parseSeatAddition } from "../../utils/admin.validation";

import { EventForm } from "./EventForm";

import type { Event } from "../../types/event.types";

import "./Admin.css";

type Action =
  | { kind: "create" }
  | { kind: "edit"; event: Event }
  | { kind: "delete"; event: Event }
  | { kind: "seats"; event: Event };

export function AdminPage() {
  const { session, signOut } = useAuth();
  const token = session?.token;

  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [seats, setSeats] = useState("");
  const [requiresRefresh, setRequiresRefresh] = useState(false);

  const activeMutation = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!token) return;

    const controller = new AbortController();

    async function load() {
      try {
        const result = await listEvents(token!, controller.signal);

        if (!controller.signal.aborted) {
          setEvents(result);
          setLoadError(null);
          setRequiresRefresh(false);
        }
      } catch (cause) {
        if (controller.signal.aborted) return;

        if (cause instanceof ApiError && cause.status === 401) {
          signOut();
          return;
        }

        setLoadError(
          cause instanceof ApiError
            ? cause.message
            : "Unable to load events.",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [token, refresh, signOut]);

  function reload() {
    if (activeMutation.current) return;

    setAction(null);
    setActionError(null);
    setLoadError(null);
    setLoading(true);
    setRefresh((previous) => previous + 1);
  }

  function openAction(next: Action) {
    if (activeMutation.current || requiresRefresh) return;

    setAction(next);
    setSeats("");
    setActionError(null);
    setSuccess(null);
  }

  function closeAction() {
    if (activeMutation.current) return;
    setAction(null);
    setActionError(null);
  }

  async function mutate(
    operation: () => Promise<void>,
    message: string,
  ) {
    if (activeMutation.current || requiresRefresh) return;

    activeMutation.current = true;
    setBusy(true);
    setActionError(null);
    setSuccess(null);

    try {
      await operation();

      if (!mounted.current) return;

      setAction(null);
      setSuccess(message);
      setLoading(true);
      setRefresh((previous) => previous + 1);
    } catch (cause) {
      if (!mounted.current) return;

      if (cause instanceof ApiError && cause.status === 401) {
        signOut();
        return;
      }

      const message = cause instanceof Error
        ? cause.message
        : "Administrator operation failed.";

      const uncertain =
        cause instanceof ApiError &&
        (
          cause.status === 0 ||
          cause.status >= 500 ||
          cause.code === "INVALID_RESPONSE"
        );

      if (uncertain) {
        setRequiresRefresh(true);
        setAction(null);
        setActionError(
          `${message} Refresh events to verify the result before retrying.`,
        );
      } else {
        setActionError(message);
      }
    } finally {
      activeMutation.current = false;

      if (mounted.current) setBusy(false);
    }
  }

  function saveEvent(payload: EventPayload) {
    if (!token || !action) return;

    if (action.kind === "create") {
      void mutate(
        async () => {
          await createEvent(payload, token);
        },
        "Event created successfully.",
      );
    }

    if (action.kind === "edit") {
      const original = action.event;

      void mutate(
        async () => {
          // Re-read current inventory before issuing the full PUT.
          const latest = await listEvents(token);

          const current = latest.find(
            (event) => event.id === original.id,
          );

          if (!current) {
            throw new Error("Event is no longer available. Refresh the dashboard.");
          }

          if (current.updatedAt !== original.updatedAt ||
              current.availableSeats !== original.availableSeats) {
            throw new Error(
              "Event or inventory changed. Refresh and reopen the editor.",
            );
          }

          await updateEvent(
            original.id,
            {
              ...payload,
              availableSeats: current.availableSeats,
            },
            token,
          );
        },
        "Event updated successfully.",
      );
    }
  }

  function confirmSeats() {
    if (!token || action?.kind !== "seats") return;

    try {
      const quantity = parseSeatAddition(seats);
      const id = action.event.id;

      void mutate(
        async () => {
          await addSeats(id, quantity, token);
        },
        "Seats added successfully.",
      );
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : "Invalid seat quantity.",
      );
    }
  }

  function confirmDelete() {
    if (!token || action?.kind !== "delete") return;

    const id = action.event.id;

    void mutate(
      async () => {
        await deleteEvent(id, token);
      },
      "Event deleted successfully.",
    );
  }

  const totalSeats = events.reduce(
    (total, event) => total + event.availableSeats,
    0,
  );

  const soldOut = events.filter(
    (event) => event.availableSeats === 0,
  ).length;

  return (
    <div className="ticketly-container admin-page">
      <header className="admin-heading">
        <div>
          <span className="admin-eyebrow">
            TICKETLY / EVENT OPERATIONS
          </span>

          <h1>Administrator dashboard</h1>

          <p className="admin-headline">CONTROL ROOM.</p>

          <p>Manage upcoming events and available ticket inventory.</p>
        </div>

        <Button
          disabled={busy || requiresRefresh}
          onClick={() => openAction({ kind: "create" })}
        >
          <Plus size={18} aria-hidden="true" />
          Create event
        </Button>
      </header>

      <section className="admin-stats" aria-label="Inventory statistics">
        <div>
          <strong>{loading || loadError ? "—" : events.length}</strong>
          <span>Upcoming events</span>
        </div>

        <div className="admin-stat-accent">
          <strong>{loading || loadError ? "—" : totalSeats}</strong>
          <span>Available seats</span>
        </div>

        <div>
          <strong>{loading || loadError ? "—" : soldOut}</strong>
          <span>Sold-out events</span>
        </div>
      </section>

      {success && (
        <div className="admin-success" role="status">
          {success}
        </div>
      )}

      {actionError && (
        <div className="admin-error" role="alert">
          {actionError}
        </div>
      )}

      {(action?.kind === "create" || action?.kind === "edit") && (
        <EventForm
          key={action.kind === "edit" ? action.event.id : "create"}
          event={action.kind === "edit" ? action.event : undefined}
          busy={busy}
          onSave={saveEvent}
          onClose={closeAction}
        />
      )}

      {action?.kind === "seats" && (
        <section className="admin-panel">
          <h2>Add seats — {action.event.name}</h2>

          <form noValidate onSubmit={(e) => {
            e.preventDefault();
            confirmSeats();
          }}>
            <Input
              label="Additional seats"
              type="number"
              min={1}
              step={1}
              value={seats}
              disabled={busy}
              onChange={(e) => setSeats(e.target.value)}
            />

            <div className="admin-actions">
              <Button type="submit" loading={busy}>
                Confirm seat addition
              </Button>

              <Button
                type="button"
                variant="secondary"
                disabled={busy}
                onClick={closeAction}
              >
                Cancel
              </Button>
            </div>
          </form>
        </section>
      )}

      {action?.kind === "delete" && (
        <section className="admin-panel admin-delete-panel">
          <h2>Delete {action.event.name}?</h2>

          <p>
            This permanently removes the event if the server
            permits deletion. Events with existing bookings
            cannot be deleted.
          </p>

          <div className="admin-actions">
            <Button
              variant="danger"
              loading={busy}
              onClick={confirmDelete}
            >
              Confirm deletion
            </Button>

            <Button
              variant="secondary"
              disabled={busy}
              onClick={closeAction}
            >
              Keep event
            </Button>
          </div>
        </section>
      )}

      <section aria-label="Event management">
        <div className="admin-list-heading">
          <h2>Event management</h2>

          <Button
            variant="secondary"
            disabled={loading || busy}
            onClick={reload}
          >
            <RefreshCw size={16} aria-hidden="true" />
            Refresh events
          </Button>
        </div>

        {loading ? (
          <LoadingIndicator />
        ) : loadError ? (
          <div className="admin-error" role="alert">
            <p>{loadError}</p>
            <Button onClick={reload}>Try again</Button>
          </div>
        ) : events.length === 0 ? (
          <EmptyState
            title="No upcoming events"
            description="Create an event to get started."
          />
        ) : (
          <div className="admin-event-list">
            {events.map((event) => (
              <article
                key={event.id}
                className="admin-event"
                aria-label={`Manage ${event.name}`}
              >
                <div className="admin-event-identity">
                  <div className="admin-ticket-icon">
                    <Ticket size={28} aria-hidden="true" />
                  </div>

                  <div>
                    <span className="admin-eyebrow">
                      {event.eventCode} / {event.category}
                    </span>

                    <h3>{event.name}</h3>
                    <p>{event.venue}</p>
                    <time dateTime={event.startsAt}>
                      {formatEventDate(event.startsAt)}
                    </time>
                  </div>
                </div>

                <div className="admin-event-inventory">
                  <strong>{formatCurrency(event.ticketPricePaise)}</strong>
                  <span>{event.availableSeats} available seats</span>
                </div>

                <div className="admin-event-actions">
                  <Button
                    variant="secondary"
                    disabled={busy || requiresRefresh}
                    onClick={() => openAction({ kind: "edit", event })}
                  >
                    <Pencil size={15} aria-hidden="true" />
                    Edit event
                  </Button>

                  <Button
                    disabled={busy || requiresRefresh}
                    onClick={() => openAction({ kind: "seats", event })}
                  >
                    <Plus size={15} aria-hidden="true" />
                    Add seats
                  </Button>

                  <Button
                    variant="danger"
                    disabled={busy || requiresRefresh}
                    onClick={() => openAction({ kind: "delete", event })}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    Delete event
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
