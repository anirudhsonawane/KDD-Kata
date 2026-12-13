import { useState } from "react";

import {
  Navigate,
  Route,
  Routes,
  useNavigate,
  useParams,
} from "react-router-dom";

import { ArrowDown, ArrowLeft, ArrowUpRight, Ticket } from "lucide-react";

import { AppLayout } from "../components/layout/AppLayout";

import type { LayoutUser } from "../components/layout/layout.types";

import { EventCard } from "../components/events/EventCard";
import { EventArtwork } from "../components/events/EventArtwork";

import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Select } from "../components/ui/Select";
import { Alert } from "../components/ui/Alert";
import { StatusBadge } from "../components/ui/StatusBadge";
import { EmptyState } from "../components/ui/EmptyState";
import { LoadingIndicator } from "../components/ui/LoadingIndicator";

import {
  formatCurrency,
  formatEventDate,
  formatTicketCount,
} from "../utils/formatters";

import { sampleEvents } from "./sampleEvents";

import "./ComponentShowcase.css";

const demoCustomer: LayoutUser = {
  id: "demo-customer",
  name: "Demo Customer",
  email: "customer@example.test",
  role: "CUSTOMER",
};

const categories = [
  { value: "", label: "All categories" },
  { value: "Music", label: "Music" },
  { value: "Technology", label: "Technology" },
  { value: "Comedy", label: "Comedy" },
];

function FeedbackShowcase() {
  return (
    <section className="showcase-feedback">
      <div className="showcase-section-heading">
        <div>
          <span className="showcase-kicker">DESIGN SYSTEM / 02</span>

          <h2>COMPONENT LAB.</h2>
        </div>
      </div>

      <div className="showcase-feedback__grid">
        <div className="showcase-panel">
          <h3>Status badges</h3>

          <div className="showcase-inline">
            <StatusBadge status="confirmed" />
            <StatusBadge status="cancelled" />
            <StatusBadge status="available" />
            <StatusBadge status="low-inventory" />
            <StatusBadge status="sold-out" />
          </div>
        </div>

        <div className="showcase-panel">
          <h3>Button states</h3>

          <div className="showcase-inline">
            <Button>Primary</Button>

            <Button variant="secondary">Secondary</Button>

            <Button variant="danger">Destructive</Button>

            <Button disabled>Disabled</Button>

            <Button loading>Processing</Button>
          </div>
        </div>

        <div className="showcase-panel">
          <h3>System feedback</h3>

          <Alert variant="success" title="Booking confirmed">
            Sample success notification.
          </Alert>

          <Alert variant="error" title="Booking unavailable">
            Sample error notification.
          </Alert>

          <Alert variant="warning" title="Limited availability">
            Sample inventory warning.
          </Alert>

          <Alert variant="info" title="Development preview">
            No actual booking has been made.
          </Alert>
        </div>

        <div className="showcase-panel">
          <h3>Form states</h3>

          <Input
            label="Email address"
            type="email"
            placeholder="you@example.com"
            helperText="Sample email input."
          />

          <Input
            label="Invalid email"
            defaultValue="invalid-email"
            error="Enter a valid email address."
          />

          <Input label="Unavailable field" defaultValue="Disabled" disabled />

          <LoadingIndicator label="Loading preview..." />
        </div>
      </div>
    </section>
  );
}

function EventsPreview() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");

  const query = search.trim().toLowerCase();

  const filteredEvents = sampleEvents.filter((event) => {
    const matchesSearch =
      event.name.toLowerCase().includes(query) ||
      event.venue.toLowerCase().includes(query);

    const matchesCategory = category === "" || event.category === category;

    return matchesSearch && matchesCategory;
  });

  function clearFilters() {
    setSearch("");
    setCategory("");
  }

  return (
    <div className="ticketly-container showcase-page">
      <section className="showcase-hero">
        <div className="showcase-hero__pattern" />

        <span className="showcase-kicker">YOUR CITY. YOUR EXPERIENCES.</span>

        <h1>
          GET OUT. <br />
          GET IN. <br />
          LIVE MORE.
        </h1>

        <p>
          Discover experiences worth showing up for. From live music to new
          ideas, your next great memory starts here.
        </p>

        <a href="#showcase-events" className="showcase-hero__link">
          Explore upcoming events
          <ArrowDown size={18} aria-hidden="true" />
        </a>

        <div className="showcase-hero__ticket" aria-hidden="true">
          <Ticket size={100} strokeWidth={1.5} />
        </div>
      </section>

      <section id="showcase-events" className="showcase-events">
        <div className="showcase-section-heading">
          <div>
            <span className="showcase-kicker">DISCOVER / 01</span>

            <h2>WHAT'S ON.</h2>
          </div>

          <span className="showcase-result-count" role="status">
            {filteredEvents.length}{" "}
            {filteredEvents.length === 1 ? "event" : "events"}
          </span>
        </div>

        <div className="showcase-filters">
          <Input
            label="Search events"
            placeholder="Search by name or venue"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <Select
            label="Category"
            options={categories}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          />

          <Button variant="secondary" onClick={clearFilters}>
            Clear filters
          </Button>
        </div>

        {filteredEvents.length > 0 ? (
          <div className="showcase-event-grid">
            {filteredEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onView={(eventId) => navigate(`/events/${eventId}`)}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No matching events"
            description="Try another search or category."
            action={<Button onClick={clearFilters}>Clear search</Button>}
          />
        )}
      </section>

      <FeedbackShowcase />
    </div>
  );
}

function EventDetailPreview() {
  const { eventId } = useParams();
  const navigate = useNavigate();

  const event = sampleEvents.find((item) => item.id === eventId);

  if (!event) {
    return (
      <div className="ticketly-container showcase-page">
        <EmptyState
          title="Event not found"
          action={
            <Button onClick={() => navigate("/events")}>Explore events</Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="ticketly-container showcase-page">
      <Button variant="secondary" onClick={() => navigate("/events")}>
        <ArrowLeft size={16} aria-hidden="true" />
        Back to events
      </Button>

      <section className="showcase-detail">
        <EventArtwork category={event.category} />

        <div className="showcase-detail__body">
          <span className="showcase-kicker">
            {event.category} / EVENT PREVIEW
          </span>

          <h1>{event.name}</h1>

          <p>{formatEventDate(event.startsAt)}</p>

          <p>{event.venue}</p>

          <strong className="showcase-detail__price">
            {formatCurrency(event.ticketPricePaise)}
          </strong>

          <p>{formatTicketCount(event.availableSeats)}</p>

          <StatusBadge
            status={
              event.availableSeats === 0
                ? "sold-out"
                : event.availableSeats < 10
                  ? "low-inventory"
                  : "available"
            }
          />

          <Alert variant="info">
            Ticket booking will be connected during the booking implementation
            phase.
          </Alert>

          <Button disabled>
            {event.availableSeats === 0 ? "Sold out" : "Booking preview only"}
          </Button>
        </div>
      </section>
    </div>
  );
}

function BookingsPreview() {
  const navigate = useNavigate();

  return (
    <div className="ticketly-container showcase-page">
      <span className="showcase-kicker">YOUR EXPERIENCES / 02</span>

      <h1 className="showcase-page-title">My bookings</h1>

      <EmptyState
        title="No bookings yet"
        description="Your next great experience is waiting."
        action={
          <Button onClick={() => navigate("/events")}>
            Explore events
            <ArrowUpRight size={16} aria-hidden="true" />
          </Button>
        }
      />
    </div>
  );
}

function AuthPreview({ title }: { title: string }) {
  return (
    <div className="ticketly-container showcase-page">
      <h1 className="showcase-page-title">{title}</h1>

      <Alert variant="info">
        Real authentication will be implemented in Step 8.3. This is a
        navigation preview only.
      </Alert>
    </div>
  );
}

export function ComponentShowcase() {
  const navigate = useNavigate();

  const [user, setUser] = useState<LayoutUser | null>(demoCustomer);

  function handleSignOut() {
    setUser(null);
    navigate("/login");
  }

  return (
    <AppLayout user={user} onSignOut={handleSignOut}>
      <div className="showcase-toolbar">
        <div className="ticketly-container showcase-toolbar__inner">
          <div>
            <strong>DEVELOPMENT SHOWCASE</strong>

            <span>Mock data · No real authentication</span>
          </div>

          <Button
            variant="secondary"
            onClick={() =>
              setUser((current) => (current ? null : demoCustomer))
            }
          >
            {user ? "Preview guest" : "Preview customer"}
          </Button>
        </div>
      </div>

      <Routes>
        <Route path="/" element={<Navigate to="/events" replace />} />

        <Route path="/events" element={<EventsPreview />} />

        <Route path="/events/:eventId" element={<EventDetailPreview />} />

        <Route
          path="/bookings"
          element={
            user ? <BookingsPreview /> : <Navigate to="/login" replace />
          }
        />

        <Route path="/login" element={<AuthPreview title="Sign in" />} />

        <Route
          path="/register"
          element={<AuthPreview title="Create account" />}
        />

        <Route path="*" element={<Navigate to="/events" replace />} />
      </Routes>
    </AppLayout>
  );
}
