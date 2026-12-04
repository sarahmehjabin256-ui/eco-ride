import { Leaf } from "lucide-react";

export function Logo({ className = "size-8" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`grid place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-sm shadow-emerald-900/30 ${className}`}
    >
      <Leaf className="size-[55%]" />
    </span>
  );
}
