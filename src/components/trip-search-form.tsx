"use client";

import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { type Place, PlaceField } from "./place-field.tsx";
import { buttonClass, Field, inputClass } from "./ui.tsx";

type Props = {
  from: Place | null;
  to: Place | null;
  date: string;
  seats: number;
  radius: number;
  compact?: boolean;
};

/** Search as a plain GET form, so results have shareable URLs. */
export function TripSearchForm({
  from: initialFrom,
  to: initialTo,
  date,
  seats,
  radius,
  compact,
}: Props) {
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  return (
    <form action="/trips" method="get" className="flex flex-col gap-4">
      <div className={`grid gap-4 ${compact ? "" : "md:grid-cols-2"}`}>
        <PlaceField
          name="from"
          label="Leaving from"
          placeholder="Area, landmark or city"
          value={from}
          onChange={setFrom}
          dotColor="#059669"
          locate
          optional
        />
        <PlaceField
          name="to"
          label="Going to"
          placeholder="Area, landmark or city"
          value={to}
          onChange={setTo}
          dotColor="#dc2626"
          optional
        />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="col-span-2 sm:col-span-1">
          <Field label="Date">
            <input
              type="date"
              name="date"
              defaultValue={date}
              className={inputClass}
            />
          </Field>
        </div>
        <Field label="Seats">
          <input
            type="number"
            name="seats"
            min={1}
            max={8}
            defaultValue={seats}
            className={inputClass}
          />
        </Field>
        <Field label="Within">
          <select name="radius" defaultValue={radius} className={inputClass}>
            {[2, 5, 10, 25, 50].map((km) => (
              <option key={km} value={km}>
                {km} km
              </option>
            ))}
          </select>
        </Field>
        <div className="col-span-2 flex items-end sm:col-span-1">
          <TzField />
          <button type="submit" className={`${buttonClass} w-full`}>
            <Search className="size-4" /> Find rides
          </button>
        </div>
      </div>
    </form>
  );
}

/** Sends the browser's UTC offset so the server can read "date" as the rider's local day. */
function TzField() {
  const [offset, setOffset] = useState("");
  useEffect(() => setOffset(String(new Date().getTimezoneOffset())), []);
  return <input type="hidden" name="tz" value={offset} />;
}
