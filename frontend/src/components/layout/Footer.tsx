import { ArrowUpRight } from "lucide-react";

import { Link } from "react-router-dom";

import type { LayoutProps } from "./layout.types";

import "./Layout.css";

export function Footer({ user, onSignOut }: LayoutProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="ticketly-footer">
      <div className="ticketly-container">
        <div className="ticketly-footer__grid">
          <div className="ticketly-footer__brand">
            <Link to="/events" className="ticketly-footer__wordmark">
              Ticketly
            </Link>

            <p className="ticketly-footer__tagline">
              LESS SCROLLING.
              <br />
              MORE LIVING.
            </p>

            <p className="ticketly-footer__description">
              Discover experiences worth showing up for. Your next great memory
              starts here.
            </p>
          </div>

          <nav
            className="ticketly-footer__navigation"
            aria-label="Footer navigation"
          >
            <h2 className="ticketly-footer__heading">Explore / 01</h2>

            <Link to="/events">
              Discover events
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>

            {user && (
              <Link to="/bookings">
                My bookings
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            )}
          </nav>

          <div className="ticketly-footer__navigation">
            <h2 className="ticketly-footer__heading">Account / 02</h2>

            {user ? (
              <>
                <span className="ticketly-footer__customer">{user.name}</span>

                {onSignOut && (
                  <button type="button" onClick={onSignOut}>
                    Sign out
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </button>
                )}
              </>
            ) : (
              <>
                <Link to="/login">
                  Sign in
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>

                <Link to="/register">
                  Create account
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="ticketly-footer__bottom">
          <span>© {year} Ticketly</span>

          <span>EXPERIENCE MORE. ↗</span>
        </div>
      </div>
    </footer>
  );
}
