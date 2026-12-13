import { Navigate, Outlet, Route, Routes } from "react-router-dom";

import { useAuth } from "../auth/auth.context";

import { LoginPage } from "../pages/auth/LoginPage";
import { RegisterPage } from "../pages/auth/RegisterPage";

import { EventsPage } from "../pages/events/EventsPage";
import { EventDetailPage } from "../pages/events/EventDetailPage";

import { AppLayout } from "../components/layout/AppLayout";

function GuestRoutes() {
  const { session } = useAuth();

  if (session) {
    return (
      <Navigate
        to={session.user.role === "ADMIN" ? "/admin" : "/events"}
        replace
      />
    );
  }

  return <Outlet />;
}

function ProtectedLayout() {
  const { session, signOut } = useAuth();

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  return <AppLayout user={session.user} onSignOut={signOut} />;
}

function AdministratorRoutes() {
  const { session } = useAuth();

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (session.user.role !== "ADMIN") {
    return <Navigate to="/events" replace />;
  }

  return <Outlet />;
}

interface RoutePageProps {
  title: string;
  description: string;
}

function RoutePage({ title, description }: RoutePageProps) {
  return (
    <section className="ticketly-container ticketly-route-page">
      <h1>{title}</h1>
      <p>{description}</p>
    </section>
  );
}

export function AppRoutes() {
  const { authenticate } = useAuth();

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/events" replace />} />

      {/* Public authentication routes */}

      <Route element={<GuestRoutes />}>
        <Route
          path="/login"
          element={<LoginPage onAuthenticated={authenticate} />}
        />

        <Route
          path="/register"
          element={<RegisterPage onAuthenticated={authenticate} />}
        />
      </Route>

      {/* Protected application routes */}

      <Route element={<ProtectedLayout />}>
        <Route path="/events" element={<EventsPage />} />

        <Route path="/events/:eventId" element={<EventDetailPage />} />

        <Route
          path="/bookings"
          element={
            <RoutePage
              title="My bookings"
              description="Your confirmed and cancelled bookings will appear here."
            />
          }
        />

        {/* Administrator-only routes */}

        <Route element={<AdministratorRoutes />}>
          <Route
            path="/admin"
            element={
              <RoutePage
                title="Administrator dashboard"
                description="Manage events and ticket inventory. The management interface is currently under development."
              />
            }
          />
        </Route>
      </Route>

      {/* Fallback route */}

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

import { Navigate, Outlet, Route, Routes } from "react-router-dom";

import { useAuth } from "../auth/auth.context";

import { LoginPage } from "../pages/auth/LoginPage";
import { RegisterPage } from "../pages/auth/RegisterPage";

import { EventsPage } from "../pages/events/EventsPage";
import { EventDetailPage } from "../pages/events/EventDetailPage";

import { BookingsPage } from "../pages/bookings/BookingsPage";

import { AppLayout } from "../components/layout/AppLayout";

function GuestRoutes() {
  const { session } = useAuth();

  if (session) {
    return (
      <Navigate
        to={session.user.role === "ADMIN" ? "/admin" : "/events"}
        replace
      />
    );
  }

  return <Outlet />;
}

function ProtectedLayout() {
  const { session, signOut } = useAuth();

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  return <AppLayout user={session.user} onSignOut={signOut} />;
}

function AdministratorRoutes() {
  const { session } = useAuth();

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (session.user.role !== "ADMIN") {
    return <Navigate to="/events" replace />;
  }

  return <Outlet />;
}

function AdminPlaceholder() {
  return (
    <section className="ticketly-container ticketly-route-page">
      <h1>Administrator dashboard</h1>

      <p>
        Manage events and ticket inventory. The management interface is
        currently under development.
      </p>
    </section>
  );
}

export function AppRoutes() {
  const { authenticate } = useAuth();

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/events" replace />} />

      <Route element={<GuestRoutes />}>
        <Route
          path="/login"
          element={<LoginPage onAuthenticated={authenticate} />}
        />

        <Route
          path="/register"
          element={<RegisterPage onAuthenticated={authenticate} />}
        />
      </Route>

      <Route element={<ProtectedLayout />}>
        <Route path="/events" element={<EventsPage />} />

        <Route path="/events/:eventId" element={<EventDetailPage />} />

        <Route path="/bookings" element={<BookingsPage />} />

        <Route element={<AdministratorRoutes />}>
          <Route path="/admin" element={<AdminPlaceholder />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
