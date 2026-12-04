import { isValidLatLng } from "./geo.ts";
import type { TripSearch } from "./trips.ts";

type Params = Record<string, string | string[] | undefined>;
export type SearchPlace = { label: string; lat: number; lng: number };

const one = (p: Params, key: string) => {
  const v = p[key];
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
};

function place(p: Params, prefix: string): SearchPlace | null {
  const lat = Number(one(p, `${prefix}Lat`));
  const lng = Number(one(p, `${prefix}Lng`));
  if (!one(p, `${prefix}Lat`) || !isValidLatLng(lat, lng)) return null;
  return {
    label: one(p, `${prefix}Label`).slice(0, 200) || `${lat}, ${lng}`,
    lat,
    lng,
  };
}

/** Reads the ride search form's query string; anything malformed is ignored. */
export function parseTripSearch(p: Params) {
  const from = place(p, "from");
  const to = place(p, "to");
  const seats = Math.min(
    8,
    Math.max(1, Math.trunc(Number(one(p, "seats"))) || 1),
  );
  const radiusNum = Number(one(p, "radius"));
  const radius = [2, 5, 10, 25, 50].includes(radiusNum) ? radiusNum : 10;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(one(p, "date")) ? one(p, "date") : "";
  const tz = Number(one(p, "tz"));
  const offsetMin = Number.isFinite(tz) && Math.abs(tz) <= 14 * 60 ? tz : 0;

  const search: TripSearch = { radiusKm: radius, minSeats: seats };
  if (from) search.near = from;
  if (to) search.goingTo = to;
  if (date) {
    const [y, m, d] = date.split("-").map(Number);
    // Local midnight on that day = UTC midnight + the browser's offset.
    const start = new Date(Date.UTC(y, m - 1, d) + offsetMin * 60_000);
    if (!Number.isNaN(start.getTime())) {
      search.dayStart = start;
      search.dayEnd = new Date(start.getTime() + 24 * 3600_000);
    }
  }
  return { from, to, seats, radius, date, search };
}
