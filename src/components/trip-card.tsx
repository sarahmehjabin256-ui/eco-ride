import { ArrowRight, Clock, Route, Users } from "lucide-react";
import Link from "next/link";
import { formatKm, formatPrice } from "@/lib/format.ts";
import type { Trip } from "@/lib/trips.ts";
import { LocalTime, RelativeTime } from "./local-time.tsx";
import { Avatar, Badge } from "./ui.tsx";

export function TripStatus({ trip }: { trip: Trip }) {
  const departed = new Date(trip.departureAt).getTime() < Date.now();
  if (trip.status === "cancelled") return <Badge tone="red">Cancelled</Badge>;
  if (departed) return <Badge>Departed</Badge>;
  if (trip.seatsLeft === 0) return <Badge tone="amber">Full</Badge>;
  return (
    <Badge tone="green">
      <Users className="size-3" />
      {trip.seatsLeft} seat{trip.seatsLeft === 1 ? "" : "s"} left
    </Badge>
  );
}

export function TripCard({
  trip,
  children,
}: {
  trip: Trip;
  children?: React.ReactNode;
}) {
  return (
    <article className="group relative rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm shadow-stone-900/[0.03] transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-sm">
          <Clock className="size-4 text-emerald-700" />
          <span className="font-medium text-stone-900">
            <LocalTime iso={trip.departureAt} />
          </span>
          <span className="hidden text-stone-500 sm:inline">
            · <RelativeTime iso={trip.departureAt} />
          </span>
        </div>
        <div className="text-right">
          <span className="text-lg font-semibold text-stone-900">
            {formatPrice(trip.priceCents)}
          </span>
          {trip.priceCents > 0 && (
            <span className="text-xs text-stone-500"> /seat</span>
          )}
        </div>
      </div>

      <ol className="relative mt-3 ml-1.5 flex flex-col gap-2.5 border-l-2 border-dashed border-stone-200 pl-4 text-sm text-stone-800">
        <li className="relative line-clamp-1">
          <span className="absolute top-1 -left-[23px] size-3 rounded-full border-2 border-white bg-emerald-600 ring-1 ring-emerald-600" />
          {trip.origin.label}
        </li>
        <li className="relative line-clamp-1">
          <span className="absolute top-1 -left-[23px] size-3 rounded-full border-2 border-white bg-red-600 ring-1 ring-red-600" />
          {trip.destination.label}
        </li>
      </ol>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-stone-600">
        <span className="flex items-center gap-1.5">
          <Avatar name={trip.driverName} size="sm" />
          {trip.driverName}
        </span>
        <span className="flex items-center gap-1">
          <Route className="size-3.5" /> {formatKm(trip.distanceKm)}
        </span>
        <span className="ml-auto">
          <TripStatus trip={trip} />
        </span>
      </div>

      <Link
        href={`/trips/${trip.id}`}
        className="absolute inset-0 rounded-2xl focus-visible:ring-4 focus-visible:ring-emerald-600/30 focus-visible:outline-none"
        aria-label={`Ride from ${trip.origin.label} to ${trip.destination.label}`}
      >
        <ArrowRight className="absolute right-4 bottom-4 hidden size-4 text-emerald-700 opacity-0 transition group-hover:opacity-100 sm:block" />
      </Link>
      {children && (
        <div className="relative z-10 mt-3 border-t border-stone-100 pt-3">
          {children}
        </div>
      )}
    </article>
  );
}
