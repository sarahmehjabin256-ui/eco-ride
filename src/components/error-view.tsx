"use client";

import { CircleAlert, House, RotateCw, WifiOff } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { buttonClass, secondaryButtonClass } from "./ui.tsx";

/** What the error pages show: a plain explanation, retry, and a reference matching the server log. */
export function ErrorView({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const [offline, setOffline] = useState(false);
  const digest =
    typeof error === "object" && error !== null && "digest" in error
      ? String(error.digest)
      : undefined;

  useEffect(() => {
    setOffline(!navigator.onLine);
    console.error("[eco-ride] page error", digest ? { digest } : "", error);
  }, [error, digest]);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-5 py-16 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-red-100 text-red-600">
        {offline ? (
          <WifiOff className="size-7" />
        ) : (
          <CircleAlert className="size-7" />
        )}
      </span>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {offline ? "You're offline" : "Something went wrong"}
        </h1>
        <p className="mt-2 text-stone-600">
          {offline
            ? "Check your internet connection, then try again."
            : "We hit a snag loading this page. It's been logged, and trying again usually fixes it."}
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => retry()} className={buttonClass}>
          <RotateCw className="size-4" /> Try again
        </button>
        <Link href="/" className={secondaryButtonClass}>
          <House className="size-4" /> Home
        </Link>
      </div>
      {digest && (
        <p className="text-xs text-stone-400">
          Reference: <code className="font-mono">{digest}</code>
        </p>
      )}
    </div>
  );
}
