"use client";

import { Leaf, Route, Send } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { createTripAction, type TripFormState } from "@/app/actions/trips.ts";
import { distanceKm } from "@/lib/geo.ts";
import { reverseGeocode } from "@/lib/geocode.ts";
import { LeafletMap, type MapMarker } from "./leaflet-map.tsx";
import { type Place, PlaceField } from "./place-field.tsx";
import { useToast } from "./toaster.tsx";
import { buttonClass, ErrorNote, Field, inputClass, Spinner } from "./ui.tsx";

type Target = "origin" | "dest";

function toLocalInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function TripForm() {
  const [state, formAction, pending] = useActionState<TripFormState, FormData>(
    createTripAction,
    {},
  );
  const [origin, setOrigin] = useState<Place | null>(null);
  const [dest, setDest] = useState<Place | null>(null);
  const [target, setTarget] = useState<Target>("origin");
  const [departure, setDeparture] = useState("");
  const [locating, setLocating] = useState(false);
  const errors = state.errors ?? {};
  const toast = useToast();
  const formRef = useRef<HTMLFormElement>(null);

  // On a rejected submit, say so and move to the first field that needs attention.
  useEffect(() => {
    if (!state.at || !state.errors) return;
    const count = Object.keys(state.errors).filter((k) => k !== "form").length;
    if (count > 0) {
      toast({
        type: "error",
        title:
          count === 1
            ? "One thing needs fixing"
            : `${count} things need fixing`,
        description: "Check the highlighted fields.",
      });
      formRef.current
        ?.querySelector<HTMLElement>("[role=alert]")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [state, toast]);

  // datetime-local has no time zone; send an exact instant from the browser's zone.
  const departureIso = departure ? new Date(departure).toISOString() : "";
  const minDeparture = toLocalInput(new Date(Date.now() + 10 * 60 * 1000));

  async function handleMapClick(lat: number, lng: number) {
    const which = target;
    const set = which === "origin" ? setOrigin : setDest;
    set({ label: "Finding address…", lat, lng });
    if (which === "origin") setTarget("dest");
    setLocating(true);
    const label = await reverseGeocode(lat, lng);
    setLocating(false);
    set((current) =>
      current && current.lat === lat && current.lng === lng
        ? { label, lat, lng }
        : current,
    );
  }

  const markers: MapMarker[] = [];
  if (origin)
    markers.push({
      ...origin,
      kind: "origin",
      label: `Pickup: ${origin.label}`,
    });
  if (dest)
    markers.push({
      ...dest,
      kind: "destination",
      label: `Drop-off: ${dest.label}`,
    });

  return (
    <form
      ref={formRef}
      action={formAction}
      className="grid gap-6 lg:grid-cols-[1fr_1.1fr]"
    >
      <div className="flex flex-col gap-5">
        <PlaceField
          name="origin"
          label="Pickup"
          placeholder="e.g. Connaught Place, New Delhi"
          value={origin}
          onChange={(place) => {
            setOrigin(place);
            if (place) setTarget("dest");
          }}
          error={errors.origin}
          dotColor="#059669"
          locate
        />
        <PlaceField
          name="dest"
          label="Drop-off"
          placeholder="e.g. Cyber City, Gurugram"
          value={dest}
          onChange={setDest}
          error={errors.dest}
          dotColor="#dc2626"
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <Field label="Departure" error={errors.departureAt}>
              <input
                type="datetime-local"
                className={inputClass}
                min={minDeparture}
                value={departure}
                onChange={(e) => setDeparture(e.target.value)}
                required
              />
              <input type="hidden" name="departureAt" value={departureIso} />
            </Field>
          </div>
          <Field label="Seats offered" error={errors.seats}>
            <input
              name="seats"
              type="number"
              min={1}
              max={8}
              defaultValue={3}
              className={inputClass}
              required
            />
          </Field>
          <div className="sm:col-span-2">
            <Field
              label="Price per seat (₹)"
              error={errors.price}
              hint="0 for a free ride"
            >
              <input
                name="price"
                type="number"
                min={0}
                step="0.01"
                defaultValue={0}
                className={inputClass}
                required
              />
            </Field>
          </div>
        </div>

        <Field
          label="Notes for riders"
          error={errors.notes}
          hint="Car, luggage space, meeting point…"
        >
          <textarea
            name="notes"
            rows={3}
            maxLength={500}
            className={inputClass}
          />
        </Field>

        {errors.form && <ErrorNote>{errors.form}</ErrorNote>}
        <button
          type="submit"
          className={buttonClass}
          disabled={pending || locating}
        >
          {pending || locating ? <Spinner /> : <Send className="size-4" />}
          {pending
            ? "Publishing…"
            : locating
              ? "Finding address…"
              : "Publish ride"}
        </button>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-stone-600">Click the map to set the</span>
          <fieldset className="inline-flex rounded-lg border border-stone-300 bg-white p-0.5">
            <legend className="sr-only">Map click sets</legend>
            {(["origin", "dest"] as const).map((t) => (
              <label
                key={t}
                className={`cursor-pointer rounded-md px-3 py-1 font-medium transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-emerald-600 ${
                  target === t
                    ? "bg-emerald-700 text-white"
                    : "text-stone-700 hover:bg-stone-100"
                }`}
              >
                <input
                  type="radio"
                  name="mapTarget"
                  value={t}
                  checked={target === t}
                  onChange={() => setTarget(t)}
                  className="sr-only"
                />
                {t === "origin" ? "Pickup" : "Drop-off"}
              </label>
            ))}
          </fieldset>
        </div>
        <LeafletMap
          markers={markers}
          lines={origin && dest ? [{ from: origin, to: dest }] : []}
          onMapClick={handleMapClick}
          className="h-[420px] cursor-crosshair"
        />
        {origin && dest && (
          <div className="flex flex-wrap gap-2 text-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1 text-stone-700">
              <Route className="size-4" /> {distanceKm(origin, dest).toFixed(1)}{" "}
              km straight-line
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-emerald-800">
              <Leaf className="size-4" /> each rider saves about{" "}
              {(distanceKm(origin, dest) * 0.12).toFixed(1)} kg CO₂
            </span>
          </div>
        )}
      </div>
    </form>
  );
}
