"use client";

import "./globals.css";
import { ErrorView } from "@/components/error-view.tsx";

/** Replaces the whole document when even the root layout fails. */
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-stone-50 px-4 font-sans text-stone-900">
        <title>Something went wrong · Eco-Ride</title>
        <ErrorView error={error} retry={retry} />
      </body>
    </html>
  );
}
