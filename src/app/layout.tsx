import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { UserNav } from "@/components/user-nav.tsx";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Eco-Ride — share rides, split costs",
    template: "%s · Eco-Ride",
  },
  description:
    "Carpool with people going your way. Offer seats, find rides, and cut emissions.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-stone-50 text-stone-900">
        <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/90 backdrop-blur">
          <nav className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 text-sm">
            <Link
              href="/"
              className="flex items-center gap-2 text-base font-semibold tracking-tight"
            >
              <span
                className="grid size-7 place-items-center rounded-lg bg-emerald-700 text-white"
                aria-hidden
              >
                ♻
              </span>
              Eco-Ride
            </Link>
            <div className="flex items-center gap-1">
              <Link
                href="/trips"
                className="rounded-lg px-3 py-1.5 text-stone-700 hover:bg-stone-100"
              >
                Find a ride
              </Link>
              <Link
                href="/trips/new"
                className="hidden rounded-lg sm:inline px-3 py-1.5 text-stone-700 hover:bg-stone-100"
              >
                Offer a ride
              </Link>
            </div>
            <div className="ml-auto">
              <Suspense
                fallback={
                  <div className="h-8 w-40 animate-pulse rounded-lg bg-stone-100" />
                }
              >
                <UserNav />
              </Suspense>
            </div>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
          {children}
        </main>
        <footer className="border-t border-stone-200 py-6 text-center text-xs text-stone-500">
          Eco-Ride · Maps © OpenStreetMap contributors
        </footer>
      </body>
    </html>
  );
}
