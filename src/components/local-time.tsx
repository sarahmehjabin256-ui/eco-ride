"use client";

/** Shows a time in the viewer's own time zone and locale. */
export function LocalTime({
  iso,
  withWeekday = true,
}: {
  iso: string;
  withWeekday?: boolean;
}) {
  const date = new Date(iso);
  return (
    <time dateTime={iso} suppressHydrationWarning>
      {date.toLocaleString(undefined, {
        weekday: withWeekday ? "short" : undefined,
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })}
    </time>
  );
}
