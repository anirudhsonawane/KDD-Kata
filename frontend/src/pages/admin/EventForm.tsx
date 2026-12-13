import { useState } from "react";
import type { FormEvent } from "react";

import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";

import type { Event } from "../../types/event.types";
import type { EventPayload } from "../../api/admin.api";

import {
  emptyEventForm,
  eventToForm,
  toEventPayload,
  type EventFormValues,
} from "../../utils/admin.validation";

interface EventFormProps {
  event?: Event;
  busy: boolean;
  onSave: (payload: EventPayload) => void;
  onClose: () => void;
}

export function EventForm({
  event,
  busy,
  onSave,
  onClose,
}: EventFormProps) {
  const [values, setValues] = useState<EventFormValues>(
    () => event ? eventToForm(event) : { ...emptyEventForm },
  );

  const [error, setError] = useState<string | null>(null);

  function update(field: keyof EventFormValues, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setError(null);
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (busy) return;

    try {
      setError(null);
      onSave(toEventPayload(values));
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Invalid event details.",
      );
    }
  }

  return (
    <section className="admin-panel" aria-label="Event editor">
      <h2>{event ? "Edit event" : "Create a new event"}</h2>

      <form noValidate onSubmit={submit}>
        <div className="admin-form-grid">
          <Input
            label="Event code"
            value={values.eventCode}
            maxLength={80}
            disabled={busy}
            required
            onChange={(e) => update("eventCode", e.target.value)}
          />

          <Input
            label="Event name"
            value={values.name}
            maxLength={200}
            disabled={busy}
            required
            onChange={(e) => update("name", e.target.value)}
          />

          <Input
            label="Venue"
            value={values.venue}
            maxLength={200}
            disabled={busy}
            required
            onChange={(e) => update("venue", e.target.value)}
          />

          <Input
            label="Category"
            value={values.category}
            maxLength={100}
            disabled={busy}
            required
            onChange={(e) => update("category", e.target.value)}
          />

          <Input
            label="Start date and time"
            type="datetime-local"
            step={0.001}
            value={values.startsAt}
            disabled={busy}
            helperText="Uses your device's local timezone."
            required
            onChange={(e) => update("startsAt", e.target.value)}
          />

          <Input
            label="Ticket price (₹)"
            type="number"
            min={0}
            step="0.01"
            value={values.ticketPrice}
            disabled={busy}
            required
            onChange={(e) => update("ticketPrice", e.target.value)}
          />

          <Input
            label="Available seats"
            type="number"
            min={0}
            step={1}
            value={values.availableSeats}
            readOnly={Boolean(event)}
            disabled={busy}
            helperText={event ? "Use Add seats to increase inventory." : undefined}
            required
            onChange={(e) => update("availableSeats", e.target.value)}
          />
        </div>

        {error && (
          <div className="admin-error" role="alert">{error}</div>
        )}

        <div className="admin-actions">
          <Button type="submit" loading={busy}>
            Save event
          </Button>

          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={onClose}
          >
            Close editor
          </Button>
        </div>
      </form>
    </section>
  );
}
