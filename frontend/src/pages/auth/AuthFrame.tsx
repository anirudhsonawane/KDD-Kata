import { useId } from "react";
import type { ReactNode } from "react";

import { ArrowUpRight, Ticket } from "lucide-react";
import { Link } from "react-router-dom";

import "./Auth.css";

interface AuthFrameProps {
  index: string;
  title: string;
  description: string;
  children: ReactNode;
}

export function AuthFrame({
  index,
  title,
  description,
  children,
}: AuthFrameProps) {
  const headingId = useId();

  return (
    <main className="auth-shell">
      <aside className="auth-brand-panel">
        <Link
          to="/login"
          className="ticketly-brand auth-brand"
          aria-label="Ticketly"
        >
          <img src="/ticketly-favicon.svg" alt="" width={48} height={48} />

          <span className="ticketly-brand__wordmark">ticketly.</span>
        </Link>

        <div className="auth-brand-message">
          <span className="auth-eyebrow">INDEPENDENT EVENT CULTURE.</span>

          <p className="auth-brand-headline">
            GET OUT.
            <br />
            GET IN.
            <br />
            LIVE MORE.
          </p>

          <Ticket
            className="auth-brand-ticket"
            size={150}
            strokeWidth={1.2}
            aria-hidden="true"
          />
        </div>

        <div className="auth-brand-bottom">
          <span>YOUR TICKET BOOKING COMPANION.</span>
          <ArrowUpRight size={30} aria-hidden="true" />
        </div>
      </aside>

      <section className="auth-form-panel" aria-labelledby={headingId}>
        <div className="auth-form-container">
          <span className="auth-eyebrow">{index} / CUSTOMER ACCESS</span>

          <h1 id={headingId}>{title}</h1>

          <p className="auth-description">{description}</p>

          {children}
        </div>
      </section>
    </main>
  );
}
