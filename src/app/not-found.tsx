import { LinkButton } from "@/components/ui.tsx";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-stone-600">That ride or page doesn&apos;t exist.</p>
      <LinkButton href="/trips">Browse rides</LinkButton>
    </div>
  );
}
