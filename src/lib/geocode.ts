// Client-side geocoding through OpenStreetMap's Nominatim service.
// Its usage policy allows only occasional, user-initiated lookups (no
// autocomplete), so callers run these on an explicit button press or map click.

export type GeocodeResult = { label: string; lat: number; lng: number };

/** A problem worth showing to the person as-is. */
export class LocationError extends Error {}

const BASE = "https://nominatim.openstreetmap.org";
const TIMEOUT_MS = 8000;

async function getJson<T>(url: string): Promise<T> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    throw new LocationError(
      "You're offline. Reconnect, or click the map to place a pin.",
    );
  }
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut =
      error instanceof DOMException && error.name === "TimeoutError";
    throw new LocationError(
      timedOut
        ? "Location search is taking too long. Try again, or click the map instead."
        : "Couldn't reach the location service. Try again, or click the map instead.",
    );
  }
  if (res.status === 429) {
    throw new LocationError(
      "Too many searches in a row. Wait a few seconds and try again.",
    );
  }
  if (!res.ok) {
    throw new LocationError(
      "Location search is unavailable right now. Click the map to place a pin.",
    );
  }
  return (await res.json()) as T;
}

export async function geocode(query: string): Promise<GeocodeResult[]> {
  const rows = await getJson<
    { display_name: string; lat: string; lon: string }[]
  >(`${BASE}/search?format=jsonv2&limit=5&q=${encodeURIComponent(query)}`);
  return rows.map((r) => ({
    label: r.display_name,
    lat: Number(r.lat),
    lng: Number(r.lon),
  }));
}

/** The address at a point, or its coordinates if the lookup fails. */
export async function reverseGeocode(
  lat: number,
  lng: number,
): Promise<string> {
  const fallback = `Pinned location (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
  try {
    const row = await getJson<{ display_name?: string }>(
      `${BASE}/reverse?format=jsonv2&zoom=17&lat=${lat}&lon=${lng}`,
    );
    return row.display_name ?? fallback;
  } catch {
    return fallback;
  }
}

/** The device's position, with messages for each way it can fail. */
export function currentPosition(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new LocationError("This browser can't share your location."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) =>
        reject(
          new LocationError(
            err.code === err.PERMISSION_DENIED
              ? "Location access is blocked. Allow it in your browser settings, or search instead."
              : err.code === err.TIMEOUT
                ? "Finding your location took too long. Try again or search instead."
                : "Couldn't find your location. Search for a place instead.",
          ),
        ),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  });
}
