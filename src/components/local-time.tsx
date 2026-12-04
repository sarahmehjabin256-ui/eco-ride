"use client";

/** Shows a time in the viewer's own time zone and locale. */
export function LocalTime({
  iso,
  withWeekday = true,
}: {
  iso: string;
  withWeekday?: boolean;
}) {
  return (
    <time dateTime={iso} suppressHydrationWarning>
      {new Date(iso).toLocaleString(undefined, {
        weekday: withWeekday ? "short" : undefined,
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })}
    </time>
  );
}

const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

/** "in 3 hours", "tomorrow", "2 days ago". */
export function RelativeTime({ iso }: { iso: string }) {
  const diffMin = (new Date(iso).getTime() - Date.now()) / 60_000;
  const abs = Math.abs(diffMin);
  const text =
    abs < 60
      ? rtf.format(Math.round(diffMin), "minute")
      : abs < 24 * 60
        ? rtf.format(Math.round(diffMin / 60), "hour")
        : rtf.format(Math.round(diffMin / (24 * 60)), "day");
  return <span suppressHydrationWarning>{text}</span>;
}
