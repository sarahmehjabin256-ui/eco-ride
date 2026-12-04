import Link from "next/link";
import { formatKm, formatPrice } from "@/lib/format.ts";
import type { Trip } from "@/lib/trips.ts";
import { LocalTime } from "./local-time.tsx";
import { Badge } from "./ui.tsx";

export function TripCard({
  trip,
  children,
}: {
  trip: Trip;
  children?: React.ReactNode;
}) {
  const departed = new Date(trip.departureAt).getTime() < Date.now();
  return (
    <div className="group rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:border-emerald-300 hover:shadow">
      <Link href={`/trips/${trip.id}`} className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="text-sm font-medium text-emerald-800">
            <LocalTime iso={trip.departureAt} />
          </div>
          <div className="text-right text-lg font-semibold text-stone-900">
            {formatPrice(trip.priceCents)}
            {trip.priceCents > 0 && (
              <span className="text-xs font-normal text-stone-500"> /seat</span>
            )}
          </div>
        </div>
        <ol className="relative ml-1.5 flex flex-col gap-2 border-l-2 border-dashed border-stone-300 pl-4 text-sm text-stone-800">
          <li className="relative line-clamp-1">
            <span className="absolute -left-[23px] top-1 size-3 rounded-full border-2 border-white bg-emerald-600" />
            {trip.origin.label}
          </li>
          <li className="relative line-clamp-1">
            <span className="absolute -left-[23px] top-1 size-3 rounded-full border-2 border-white bg-red-600" />
            {trip.destination.label}
          </li>
        </ol>
        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600">
          <span>Driver: {trip.driverName}</span>
          <span aria-hidden>·</span>
          <span>{formatKm(trip.distanceKm)}</span>
          <span className="ml-auto flex gap-1.5">
            {trip.status === "cancelled" ? (
              <Badge tone="red">Cancelled</Badge>
            ) : departed ? (
              <Badge>Departed</Badge>
            ) : trip.seatsLeft === 0 ? (
              <Badge tone="amber">Full</Badge>
            ) : (
              <Badge tone="green">
                {trip.seatsLeft} seat{trip.seatsLeft === 1 ? "" : "s"} left
              </Badge>
            )}
          </span>
        </div>
      </Link>
      {children && (
        <div className="mt-3 border-t border-stone-100 pt-3">{children}</div>
      )}
    </div>
  );
}
