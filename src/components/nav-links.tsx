"use client";

import { CarFront, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  {
    href: "/trips",
    label: "Find a ride",
    icon: Search,
    match: (p: string) => p === "/trips" || /^\/trips\/\d+/.test(p),
  },
  {
    href: "/trips/new",
    label: "Offer a ride",
    icon: CarFront,
    match: (p: string) => p === "/trips/new",
  },
];

export function NavLinks() {
  const pathname = usePathname();
  return (
    <div className="flex items-center gap-1">
      {LINKS.map(({ href, label, icon: Icon, match }) => {
        const active = match(pathname);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 transition sm:px-3 ${
              active
                ? "bg-emerald-50 text-emerald-800"
                : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
            }`}
          >
            <Icon className="size-4" aria-hidden />
            <span className="hidden sm:inline">{label}</span>
            <span className="sr-only sm:hidden">{label}</span>
          </Link>
        );
      })}
    </div>
  );
}
