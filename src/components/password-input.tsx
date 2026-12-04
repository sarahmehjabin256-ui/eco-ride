"use client";

import { Eye, EyeOff } from "lucide-react";
import { type ComponentProps, useState } from "react";
import { inputClass } from "./ui.tsx";

/** A password field with a show/hide toggle. */
export function PasswordInput(props: Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? "text" : "password"}
        className={`${inputClass} pr-11`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-lg p-2 text-stone-500 transition hover:bg-stone-100 hover:text-stone-800"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

/** A rough 0-4 strength score, matching the server's rules at level 2. */
export function passwordScore(pw: string): number {
  if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw))
    return pw ? 1 : 0;
  let score = 2;
  if (pw.length >= 12) score++;
  if (/[^A-Za-z0-9]/.test(pw) && /[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  return score;
}

const LEVELS = [
  { label: "", color: "bg-stone-200" },
  {
    label: "Too weak: use 8+ characters with a letter and a number",
    color: "bg-red-500",
  },
  { label: "Okay", color: "bg-amber-500" },
  { label: "Good", color: "bg-emerald-500" },
  { label: "Strong", color: "bg-emerald-600" },
];

export function PasswordStrength({ password }: { password: string }) {
  const score = passwordScore(password);
  if (!password)
    return (
      <span className="text-stone-500">
        At least 8 characters, with a letter and a number.
      </span>
    );
  return (
    <div className="flex flex-col gap-1.5" aria-live="polite">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-full transition ${i <= score ? LEVELS[score].color : "bg-stone-200"}`}
          />
        ))}
      </div>
      <span className={score < 2 ? "text-red-700" : "text-stone-600"}>
        {LEVELS[score].label}
      </span>
    </div>
  );
}
