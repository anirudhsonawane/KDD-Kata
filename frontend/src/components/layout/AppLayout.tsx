import type { ReactNode } from "react";

import { Outlet } from "react-router-dom";

import { Navbar } from "./Navbar";
import { Footer } from "./Footer";

import type { LayoutProps } from "./layout.types";

import "./Layout.css";

interface AppLayoutProps extends LayoutProps {
  children?: ReactNode;
}

export function AppLayout({ user, onSignOut, children }: AppLayoutProps) {
  return (
    <div className="ticketly-layout">
      <a href="#main-content" className="ticketly-skip-link">
        Skip to main content
      </a>

      <Navbar user={user} onSignOut={onSignOut} />

      <main id="main-content" className="ticketly-layout__main" tabIndex={-1}>
        {children ?? <Outlet />}
      </main>

      <Footer user={user} onSignOut={onSignOut} />
    </div>
  );
}
