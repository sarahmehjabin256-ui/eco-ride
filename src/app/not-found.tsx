import { MapPinOff } from "lucide-react";
import { LinkButton } from "@/components/ui.tsx";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-5 py-16 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-stone-200 text-stone-600">
        <MapPinOff className="size-7" />
      </span>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          We couldn&apos;t find that
        </h1>
        <p className="mt-2 text-stone-600">
          The ride may have been removed, or the link is mistyped.
        </p>
      </div>
      <div className="flex gap-3">
        <LinkButton href="/trips">Browse rides</LinkButton>
        <LinkButton href="/" variant="secondary">
          Home
        </LinkButton>
      </div>
    </div>
  );
}
