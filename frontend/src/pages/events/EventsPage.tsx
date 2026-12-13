import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import { ArrowDownRight, Search, SlidersHorizontal } from "lucide-react";

import { useNavigate } from "react-router-dom";

import { useAuth } from "../../auth/auth.context";

import {
  listEvents,
  searchEvents,
  type EventFilters,
} from "../../api/events.api";

import { ApiError } from "../../api/client";

import { EventCard } from "../../components/events/EventCard";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { Button } from "../../components/ui/Button";
import { LoadingIndicator } from "../../components/ui/LoadingIndicator";
import { EmptyState } from "../../components/ui/EmptyState";

import type { Event } from "../../types/event.types";

import "./EventPages.css";

interface FilterValues {
  name: string;
  venue: string;
  category: string;
  from: string;
  to: string;
  minPrice: string;
  maxPrice: string;
}

const initialFilters: FilterValues = {
  name: "",
  venue: "",
  category: "",
  from: "",
  to: "",
  minPrice: "",
  maxPrice: "",
};

const MAX_INTEGER = 2147483647;

function priceToPaise(value: string): number | undefined {
  const normalized = value.trim();

  if (!normalized) {
    return undefined;
  }

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    throw new Error("Enter a valid non-negative ticket price.");
  }

  const [whole, fraction = ""] = normalized.split(".");

  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));

  if (!Number.isSafeInteger(paise) || paise > MAX_INTEGER) {
    throw new Error("Ticket price exceeds the supported range.");
  }

  return paise;
}

function createFilters(values: FilterValues): EventFilters {
  const minPricePaise = priceToPaise(values.minPrice);
  const maxPricePaise = priceToPaise(values.maxPrice);

  if (
    minPricePaise !== undefined &&
    maxPricePaise !== undefined &&
    minPricePaise > maxPricePaise
  ) {
    throw new Error("Minimum price cannot exceed maximum price.");
  }

  if (values.from && values.to && values.from > values.to) {
    throw new Error("Start date cannot be after the end date.");
  }

  return {
    name: values.name.trim(),
    venue: values.venue.trim(),
    category: values.category,
    from: values.from,
    to: values.to,
    minPricePaise,
    maxPricePaise,
  };
}

export function EventsPage() {
  const { session, signOut } = useAuth();

  const navigate = useNavigate();

  const token = session?.token;

  const [events, setEvents] = useState<Event[]>([]);
  const [categories, setCategories] = useState<string[]>([]);

  const [values, setValues] = useState<FilterValues>(initialFilters);

  const [query, setQuery] = useState<{
    filters: EventFilters | null;
  }>({ filters: null });

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const [filterError, setFilterError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      return;
    }

    const controller = new AbortController();

    async function loadEvents() {
      try {
        const result = query.filters
          ? await searchEvents(query.filters, token!, controller.signal)
          : await listEvents(token!, controller.signal);

        if (controller.signal.aborted) {
          return;
        }

        setEvents(result);
        setError(null);

        if (!query.filters) {
          setCategories(
            Array.from(new Set(result.map((event) => event.category))).sort(),
          );
        }
      } catch (cause) {
        if (controller.signal.aborted) {
          return;
        }

        if (cause instanceof ApiError && cause.status === 401) {
          signOut();
          return;
        }

        setEvents([]);

        setError(
          cause instanceof ApiError
            ? cause.message
            : "Unable to load events. Please try again.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadEvents();

    return () => controller.abort();
  }, [token, query, signOut]);

  function update(field: keyof FilterValues, value: string) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));

    setFilterError(null);
  }

  function applyQuery(filters: EventFilters | null) {
    setLoading(true);
    setError(null);
    setQuery({ filters });
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      const filters = createFilters(values);

      setFilterError(null);
      applyQuery(filters);
    } catch (cause) {
      setFilterError(
        cause instanceof Error ? cause.message : "Invalid search filters.",
      );
    }
  }

  function clearFilters() {
    setValues(initialFilters);
    setFilterError(null);
    applyQuery(null);
  }

  return (
    <div className="ticketly-container events-page">
      <section className="events-hero">
        <div>
          <span className="events-eyebrow">
            TICKETLY / DISCOVER SOMETHING NEW
          </span>

          <h1>Explore events</h1>

          <p className="events-hero__headline">GET OUT. GET IN. LIVE MORE.</p>

          <p>Discover experiences worth showing up for.</p>
        </div>

        <ArrowDownRight
          className="events-hero__arrow"
          size={120}
          strokeWidth={1.6}
          aria-hidden="true"
        />
      </section>

      <section className="events-discovery" aria-labelledby="discovery-heading">
        <div className="events-section-heading">
          <h2 id="discovery-heading">WHAT'S ON.</h2>

          <span role="status">
            {loading
              ? "Loading events..."
              : error
                ? "Events unavailable"
                : `${events.length} ${
                    events.length === 1 ? "event" : "events"
                  } found`}
          </span>
        </div>

        <form className="events-filter" noValidate onSubmit={handleSearch}>
          <div className="events-filter__heading">
            <SlidersHorizontal size={18} aria-hidden="true" />
            Search and filter
          </div>

          <div className="events-filter__grid">
            <Input
              label="Event name"
              placeholder="Search events"
              value={values.name}
              onChange={(e) => update("name", e.target.value)}
            />

            <Input
              label="Venue"
              placeholder="City or venue"
              value={values.venue}
              onChange={(e) => update("venue", e.target.value)}
            />

            <Select
              label="Category"
              value={values.category}
              options={[
                { value: "", label: "All categories" },
                ...categories.map((category) => ({
                  value: category,
                  label: category,
                })),
              ]}
              onChange={(e) => update("category", e.target.value)}
            />

            <Input
              label="From date"
              type="date"
              value={values.from}
              onChange={(e) => update("from", e.target.value)}
            />

            <Input
              label="To date"
              type="date"
              value={values.to}
              onChange={(e) => update("to", e.target.value)}
            />

            <Input
              label="Minimum price (₹)"
              type="number"
              min={0}
              step="0.01"
              placeholder="0"
              value={values.minPrice}
              onChange={(e) => update("minPrice", e.target.value)}
            />

            <Input
              label="Maximum price (₹)"
              type="number"
              min={0}
              step="0.01"
              placeholder="Any price"
              value={values.maxPrice}
              onChange={(e) => update("maxPrice", e.target.value)}
            />
          </div>

          <p className="events-filter__note">
            Date filters use UTC calendar-day boundaries. Event times are
            displayed in IST.
          </p>

          {filterError && (
            <div className="events-error" role="alert">
              {filterError}
            </div>
          )}

          <div className="events-filter__actions">
            <Button type="submit">
              <Search size={16} aria-hidden="true" />
              Search events
            </Button>

            <Button type="button" variant="secondary" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        </form>

        <div className="events-results" aria-busy={loading}>
          {loading ? (
            <LoadingIndicator />
          ) : error ? (
            <div className="events-error" role="alert">
              <p>{error}</p>

              <Button onClick={() => applyQuery(query.filters)}>
                Try again
              </Button>
            </div>
          ) : events.length === 0 ? (
            <EmptyState
              title={
                query.filters ? "No matching events" : "No upcoming events"
              }
              description="Try changing your filters or check back later."
              action={<Button onClick={clearFilters}>Clear filters</Button>}
            />
          ) : (
            <div className="events-grid">
              {events.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onView={(id) => navigate(`/events/${id}`)}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
