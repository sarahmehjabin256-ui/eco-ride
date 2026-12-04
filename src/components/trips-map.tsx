"use client";

import type { Trip } from "@/lib/trips.ts";
import { LeafletMap, type MapMarker } from "./leaflet-map.tsx";

/** Pickup and drop-off of each trip, joined by a line. */
export function TripsMap({
  trips,
  search = [],
  className,
}: {
  trips: Pick<Trip, "id" | "origin" | "destination">[];
  search?: { lat: number; lng: number; label: string }[];
  className?: string;
}) {
  const markers: MapMarker[] = [];
  for (const t of trips) {
    const href = `/trips/${t.id}`;
    markers.push({
      ...t.origin,
      kind: "origin",
      label: `Pickup: ${t.origin.label}`,
      href,
    });
    markers.push({
      ...t.destination,
      kind: "destination",
      label: `Drop-off: ${t.destination.label}`,
      href,
    });
  }
  for (const s of search) markers.push({ ...s, kind: "search" });
  return (
    <LeafletMap
      markers={markers}
      lines={trips.map((t) => ({ from: t.origin, to: t.destination }))}
      className={className}
    />
  );
}
