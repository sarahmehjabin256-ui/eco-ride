"use client";

import { useState } from "react";
import { type GeocodeResult, geocode } from "@/lib/geocode.ts";
import { inputClass, secondaryButtonClass } from "./ui.tsx";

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
};

/**
 * A place chosen by searching OpenStreetMap or by clicking the map.
 * Submits as <name>Label, <name>Lat and <name>Lng.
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
}: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodeResult[] | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  async function search() {
    if (query.trim().length < 3) {
      setStatus("Type at least 3 characters.");
      return;
    }
    setSearching(true);
    setStatus(null);
    try {
      const found = await geocode(query.trim());
      setResults(found);
      if (found.length === 0)
        setStatus("No places found. Try another name or click the map.");
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Search failed.");
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <span className="flex items-center gap-2 font-medium text-stone-700">
        <span
          className="size-2.5 rounded-full"
          style={{ background: dotColor }}
        />
        {label}
        {optional && (
          <span className="font-normal text-stone-400">(optional)</span>
        )}
      </span>
      {value ? (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
          <span className="line-clamp-2 text-stone-800">{value.label}</span>
          <button
            type="button"
            className="shrink-0 text-emerald-800 underline-offset-2 hover:underline"
            onClick={() => {
              onChange(null);
              setResults(null);
            }}
          >
            Change
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            className={inputClass}
            placeholder={placeholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                search();
              }
            }}
            aria-invalid={Boolean(error)}
          />
          <button
            type="button"
            className={secondaryButtonClass}
            onClick={search}
            disabled={searching}
          >
            {searching ? "…" : "Search"}
          </button>
        </div>
      )}
      {!value && results && results.length > 0 && (
        <ul className="max-h-56 overflow-auto rounded-lg border border-stone-200 bg-white shadow-sm">
          {results.map((r) => (
            <li key={`${r.lat},${r.lng}`}>
              <button
                type="button"
                className="w-full px-3 py-2 text-left hover:bg-emerald-50"
                onClick={() => {
                  onChange(r);
                  setResults(null);
                  setQuery("");
                }}
              >
                {r.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      {status && <span className="text-stone-500">{status}</span>}
      {error && (
        <span role="alert" className="text-red-700">
          {error}
        </span>
      )}
      <input type="hidden" name={`${name}Label`} value={value?.label ?? ""} />
      <input type="hidden" name={`${name}Lat`} value={value?.lat ?? ""} />
      <input type="hidden" name={`${name}Lng`} value={value?.lng ?? ""} />
    </div>
  );
}
