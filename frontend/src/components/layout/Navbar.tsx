import { useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import { ArrowUpRight, ChevronDown, Menu, X, LogOut } from "lucide-react";

import { Link, NavLink } from "react-router-dom";

import type { LayoutProps } from "./layout.types";

import "./Layout.css";

export function Navbar({ user, onSignOut }: LayoutProps) {
  const [accountOpen, setAccountOpen] = useState(false);

  const [navigationOpen, setNavigationOpen] = useState(false);

  const navigationId = useId();
  const accountId = useId();

  const accountButtonRef = useRef<HTMLButtonElement>(null);

  const navigationButtonRef = useRef<HTMLButtonElement>(null);

  function closePanels() {
    setAccountOpen(false);
    setNavigationOpen(false);
  }

  function toggleAccount() {
    setNavigationOpen(false);
    setAccountOpen((previous) => !previous);
  }

  function toggleNavigation() {
    setAccountOpen(false);
    setNavigationOpen((previous) => !previous);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "Escape") {
      return;
    }

    if (accountOpen) {
      setAccountOpen(false);
      accountButtonRef.current?.focus();
    } else if (navigationOpen) {
      setNavigationOpen(false);
      navigationButtonRef.current?.focus();
    }
  }

  function handleSignOut() {
    closePanels();
    onSignOut?.();
  }

  const initial = user?.name.trim().charAt(0).toUpperCase() || "U";

  return (
    <header className="ticketly-header" onKeyDown={handleKeyDown}>
      <div className="ticketly-brand-strip">
        <div className="ticketly-container ticketly-brand-strip__inner">
          <span>INDEPENDENT EVENT CULTURE.</span>

          <span>TICKETLY / {new Date().getFullYear()}</span>
        </div>
      </div>

      <div className="ticketly-container ticketly-navbar">
        {/* Brand icon and wordmark */}
        <Link to="/events" className="ticketly-brand" onClick={closePanels}>
          <img
            className="ticketly-brand__icon"
            src="/ticketly-favicon.svg"
            alt="Ticketly"
            width={42}
            height={42}
          />

          <span className="ticketly-brand__wordmark" aria-hidden="true">
            ticketly.
          </span>
        </Link>

        {/* Primary navigation */}
        <nav
          id={navigationId}
          className="ticketly-navbar__links"
          aria-label="Primary navigation"
          data-open={navigationOpen}
        >
          <NavLink
            to="/events"
            className="ticketly-navbar__link"
            onClick={closePanels}
          >
            Explore events
          </NavLink>

          {user && (
            <NavLink
              to="/bookings"
              className="ticketly-navbar__link"
              onClick={closePanels}
            >
              My bookings
            </NavLink>
          )}

          {user?.role === "ADMIN" && (
            <NavLink
              to="/admin"
              className="ticketly-navbar__link"
              onClick={closePanels}
            >
              Admin dashboard
            </NavLink>
          )}
        </nav>

        {/* Account and mobile navigation */}
        <div className="ticketly-navbar__actions">
          {user ? (
            <div
              className="ticketly-account"
              onBlur={(event) => {
                if (
                  !event.currentTarget.contains(
                    event.relatedTarget as Node | null,
                  )
                ) {
                  setAccountOpen(false);
                }
              }}
            >
              <button
                ref={accountButtonRef}
                type="button"
                className="ticketly-account__trigger"
                aria-label="Account"
                aria-expanded={accountOpen}
                aria-controls={accountId}
                onClick={toggleAccount}
              >
                <span className="ticketly-account__avatar" aria-hidden="true">
                  {initial}
                </span>

                <span className="ticketly-account__label">Account</span>

                <ChevronDown
                  size={15}
                  aria-hidden="true"
                  className="ticketly-account__chevron"
                />
              </button>

              <div
                id={accountId}
                className="ticketly-account__panel"
                hidden={!accountOpen}
              >
                {accountOpen && (
                  <>
                    <div className="ticketly-account__identity">
                      <strong>{user.name}</strong>

                      <span>{user.email}</span>
                    </div>

                    {onSignOut && (
                      <button
                        type="button"
                        className="ticketly-account__signout"
                        onClick={handleSignOut}
                      >
                        <LogOut size={16} aria-hidden="true" />
                        Sign out
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          ) : (
            <Link
              to="/login"
              className="ticketly-navbar__signin"
              onClick={closePanels}
            >
              Sign in
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          )}

          <button
            ref={navigationButtonRef}
            type="button"
            className="ticketly-navbar__toggle"
            aria-label="Toggle navigation"
            aria-controls={navigationId}
            aria-expanded={navigationOpen}
            onClick={toggleNavigation}
          >
            {navigationOpen ? (
              <X size={22} aria-hidden="true" />
            ) : (
              <Menu size={22} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
