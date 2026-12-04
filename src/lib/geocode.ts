// Client-side geocoding through OpenStreetMap's Nominatim service.
// Its usage policy allows only occasional, user-initiated lookups (no
// autocomplete), so callers run these on an explicit button press or map click.

export type GeocodeResult = { label: string; lat: number; lng: number };

const BASE = "https://nominatim.openstreetmap.org";

export async function geocode(query: string): Promise<GeocodeResult[]> {
  const url = `${BASE}/search?format=jsonv2&limit=5&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error("Location search is unavailable right now.");
  const rows = (await res.json()) as {
    display_name: string;
    lat: string;
    lon: string;
  }[];
  return rows.map((r) => ({
    label: r.display_name,
    lat: Number(r.lat),
    lng: Number(r.lon),
  }));
}

export async function reverseGeocode(
  lat: number,
  lng: number,
): Promise<string> {
  const fallback = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  try {
    const res = await fetch(
      `${BASE}/reverse?format=jsonv2&zoom=17&lat=${lat}&lon=${lng}`,
      { headers: { Accept: "application/json" } },
    );
    if (!res.ok) return fallback;
    const row = (await res.json()) as { display_name?: string };
    return row.display_name ?? fallback;
  } catch {
    return fallback;
  }
}
