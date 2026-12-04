"use client";

import { Crosshair, MapPin, Search, X } from "lucide-react";
import { useId, useState } from "react";
import {
  currentPosition,
  type GeocodeResult,
  geocode,
  LocationError,
  reverseGeocode,
} from "@/lib/geocode.ts";
import { inputClass, Spinner, secondaryButtonClass } from "./ui.tsx";

export type Place = { label: string; lat: number; lng: number };

type Props = {
  name: string;
  label: string;
  placeholder: string;
  value: Place | null;
  onChange: (place: Place | null) => void;
  error?: string;
  dotColor: string;
  optional?: boolean;
  /** Offer a "use my location" button. */
  locate?: boolean;
};

const message = (e: unknown) =>
  e instanceof LocationError
    ? e.message
    : "Something went wrong. Try again or click the map.";

/**
 * A place chosen by searching OpenStreetMap, by the device's location, or by
 * clicking the map. Submits as <name>Label, <name>Lat and <name>Lng.
 */
export function PlaceField({
  name,
  label,
  placeholder,
  value,
  onChange,
  error,
  dotColor,
  optional,
  locate,
}: Props) {
  const inputId = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodeResult[] | null>(null);
  const [status, setStatus] = useState<{
    tone: "info" | "error";
    text: string;
  } | null>(null);
  const [busy, setBusy] = useState<"search" | "locate" | null>(null);

  async function search() {
    const q = query.trim();
    if (q.length < 3) {
      setStatus({
        tone: "error",
        text: "Type at least 3 characters to search.",
      });
      return;
    }
    setBusy("search");
    setStatus(null);
    setResults(null);
    try {
      const found = await geocode(q);
      setResults(found);
      if (found.length === 0) {
        setStatus({
          tone: "info",
          text: `No places match "${q}". Try a nearby landmark, or click the map.`,
        });
      }
    } catch (e) {
      setStatus({ tone: "error", text: message(e) });
    } finally {
      setBusy(null);
    }
  }

  async function useMyLocation() {
    setBusy("locate");
    setStatus(null);
    try {
      const { lat, lng } = await currentPosition();
      onChange({ label: await reverseGeocode(lat, lng), lat, lng });
    } catch (e) {
      setStatus({ tone: "error", text: message(e) });
    } finally {
      setBusy(null);
    }
  }

  const shownError =
    error ?? (status?.tone === "error" ? status.text : undefined);

  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <label
        htmlFor={inputId}
        className="flex items-center gap-2 font-medium text-stone-700"
      >
        <span
          className="size-2.5 rounded-full ring-4 ring-current/15"
          style={{ background: dotColor, color: dotColor }}
        />
        {label}
        {optional && (
          <span className="font-normal text-stone-400">optional</span>
        )}
      </label>
      {value ? (
        <div className="flex animate-fade-in items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5">
          <MapPin className="mt-0.5 size-4 shrink-0 text-emerald-700" />
          <span className="line-clamp-2 flex-1 text-stone-800">
            {value.label}
          </span>
          <button
            type="button"
            aria-label={`Clear ${label.toLowerCase()}`}
            className="-m-1 rounded-md p-1 text-stone-500 transition hover:bg-white hover:text-stone-900"
            onClick={() => {
              onChange(null);
              setResults(null);
              setStatus(null);
            }}
          >
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400" />
            <input
              id={inputId}
              className={`${inputClass} pl-9`}
              placeholder={placeholder}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (status?.tone === "error") setStatus(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  search();
                }
              }}
              aria-invalid={Boolean(shownError)}
            />
          </div>
          <button
            type="button"
            className={secondaryButtonClass}
            onClick={search}
            disabled={busy !== null}
          >
            {busy === "search" ? <Spinner /> : "Search"}
          </button>
          {locate && (
            <button
              type="button"
              className={`${secondaryButtonClass} px-3`}
              onClick={useMyLocation}
              disabled={busy !== null}
              title="Use my location"
              aria-label="Use my location"
            >
              {busy === "locate" ? (
                <Spinner />
              ) : (
                <Crosshair className="size-4" />
              )}
            </button>
          )}
        </div>
      )}
      {!value && results && results.length > 0 && (
        <ul className="max-h-60 animate-fade-in overflow-auto rounded-xl border border-stone-200 bg-white p-1 shadow-lg shadow-stone-900/5">
          {results.map((r) => (
            <li key={`${r.lat},${r.lng}`}>
              <button
                type="button"
                className="flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left transition hover:bg-emerald-50"
                onClick={() => {
                  onChange(r);
                  setResults(null);
                  setQuery("");
                }}
              >
                <MapPin className="mt-0.5 size-4 shrink-0 text-stone-400" />
                <span className="line-clamp-2">{r.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {status?.tone === "info" && (
        <span className="text-stone-500">{status.text}</span>
      )}
      {shownError && (
        <span role="alert" className="animate-fade-in text-red-700">
          {shownError}
        </span>
      )}
      <input type="hidden" name={`${name}Label`} value={value?.label ?? ""} />
      <input type="hidden" name={`${name}Lat`} value={value?.lat ?? ""} />
      <input type="hidden" name={`${name}Lng`} value={value?.lng ?? ""} />
    </div>
  );
}
