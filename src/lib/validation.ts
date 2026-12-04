import { isValidLatLng } from "./geo.ts";
import type { NewTrip, Place } from "./trips.ts";

export type FieldErrors = Record<string, string>;
export type Parsed<T> =
  | { ok: true; data: T }
  | { ok: false; errors: FieldErrors };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD = 8;
const MAX_PASSWORD = 128;

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function parseSignup(
  form: FormData,
): Parsed<{ name: string; email: string; password: string }> {
  const name = text(form, "name");
  const email = text(form, "email").toLowerCase();
  const raw = form.get("password");
  const password = typeof raw === "string" ? raw : "";
  const errors: FieldErrors = {};
  if (name.length < 2 || name.length > 60) {
    errors.name = "Enter a name between 2 and 60 characters.";
  }
  if (!EMAIL_RE.test(email) || email.length > 254) {
    errors.email = "Enter a valid email address.";
  }
  if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
    errors.password = `Use ${MIN_PASSWORD} to ${MAX_PASSWORD} characters.`;
  } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.password = "Include at least one letter and one number.";
  }
  if (password !== form.get("confirm")) {
    errors.confirm ??= "Passwords don't match.";
  }
  return Object.keys(errors).length
    ? { ok: false, errors }
    : { ok: true, data: { name, email, password } };
}

export function parseLogin(
  form: FormData,
): Parsed<{ email: string; password: string }> {
  const email = text(form, "email").toLowerCase();
  const raw = form.get("password");
  const password = typeof raw === "string" ? raw : "";
  if (!email || !password || password.length > MAX_PASSWORD) {
    return { ok: false, errors: { form: "Enter your email and password." } };
  }
  return { ok: true, data: { email, password } };
}

function parsePlace(form: FormData, prefix: string): Place | null {
  const label = text(form, `${prefix}Label`).slice(0, 200);
  const lat = Number(text(form, `${prefix}Lat`));
  const lng = Number(text(form, `${prefix}Lng`));
  if (!label || !text(form, `${prefix}Lat`) || !isValidLatLng(lat, lng)) {
    return null;
  }
  return { label, lat, lng };
}

export function parseTrip(
  form: FormData,
  now: Date = new Date(),
): Parsed<NewTrip> {
  const errors: FieldErrors = {};
  const origin = parsePlace(form, "origin");
  const destination = parsePlace(form, "dest");
  if (!origin) errors.origin = "Pick a starting point on the map.";
  if (!destination) errors.dest = "Pick a destination on the map.";
  if (
    origin &&
    destination &&
    origin.lat === destination.lat &&
    origin.lng === destination.lng
  ) {
    errors.dest = "Destination must differ from the starting point.";
  }

  const departureAt = new Date(text(form, "departureAt"));
  if (Number.isNaN(departureAt.getTime())) {
    errors.departureAt = "Choose a departure date and time.";
  } else if (departureAt.getTime() < now.getTime() + 5 * 60 * 1000) {
    errors.departureAt = "Departure must be at least 5 minutes from now.";
  } else if (departureAt.getTime() > now.getTime() + 365 * 24 * 3600 * 1000) {
    errors.departureAt = "Departure must be within the next year.";
  }

  const seats = Number(text(form, "seats"));
  if (!Number.isInteger(seats) || seats < 1 || seats > 8) {
    errors.seats = "Offer between 1 and 8 seats.";
  }

  const priceText = text(form, "price") || "0";
  const price = Number(priceText);
  if (!/^\d+(\.\d{1,2})?$/.test(priceText) || price > 100_000) {
    errors.price = "Enter a price like 150 or 149.50.";
  }

  const notes = text(form, "notes");
  if (notes.length > 500) errors.notes = "Keep notes under 500 characters.";

  if (Object.keys(errors).length || !origin || !destination) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    data: {
      origin,
      destination,
      departureAt,
      seats,
      priceCents: Math.round(price * 100),
      notes,
    },
  };
}

/** Only same-site paths, so a crafted ?next= can't send someone off to another site. */
export function safeRedirectPath(
  value: unknown,
  fallback = "/dashboard",
): string {
  if (typeof value !== "string") return fallback;
  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.startsWith("/\\")
  ) {
    return fallback;
  }
  return value;
}
