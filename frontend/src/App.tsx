import { BrowserRouter } from "react-router-dom";

import { ComponentShowcase } from "./dev/ComponentShowcase";

export default function App() {
  if (import.meta.env.DEV) {
    return (
      <BrowserRouter>
        <ComponentShowcase />
      </BrowserRouter>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="text-center">
        <h1 className="text-4xl font-bold">Ticketly</h1>

        <p className="mt-4">Customer application under development.</p>
      </div>
    </main>
  );
}
