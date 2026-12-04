import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/logo.tsx";
import { NavLinks } from "@/components/nav-links.tsx";
import { ToastProvider } from "@/components/toaster.tsx";
import { UserNav } from "@/components/user-nav.tsx";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Eco-Ride: share rides, split costs",
    template: "%s · Eco-Ride",
  },
  description:
    "Carpool with people going your way. Offer seats, find rides, and cut emissions.",
};

export const viewport: Viewport = { themeColor: "#047857" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-stone-50 text-stone-900 selection:bg-emerald-200">
        <ToastProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:shadow"
          >
            Skip to content
          </a>
          <header className="sticky top-0 z-[500] border-b border-stone-200/80 bg-white/85 backdrop-blur-md">
            <nav className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 text-sm sm:gap-4">
              <Link
                href="/"
                className="mr-1 flex items-center gap-2 text-base font-semibold tracking-tight"
              >
                <Logo />
                <span className="hidden xs:inline sm:inline">Eco-Ride</span>
              </Link>
              <Suspense fallback={<div className="h-8 w-24" />}>
                <NavLinks />
              </Suspense>
              <div className="ml-auto">
                <Suspense
                  fallback={
                    <div className="h-9 w-24 animate-pulse rounded-full bg-stone-100" />
                  }
                >
                  <UserNav />
                </Suspense>
              </div>
            </nav>
          </header>
          <main
            id="main"
            className="mx-auto w-full max-w-6xl flex-1 animate-fade-up px-4 py-8 sm:py-10"
          >
            {children}
          </main>
          <footer className="border-t border-stone-200 bg-white">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-stone-500 sm:flex-row">
              <span className="flex items-center gap-2">
                <Logo className="size-5" /> Eco-Ride: fewer cars, cleaner air.
              </span>
              <span>
                Maps ©{" "}
                <a
                  href="https://www.openstreetmap.org/copyright"
                  className="underline-offset-2 hover:underline"
                >
                  OpenStreetMap
                </a>{" "}
                contributors
              </span>
            </div>
          </footer>
        </ToastProvider>
      </body>
    </html>
  );
}
