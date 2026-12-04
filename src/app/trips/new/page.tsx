import { CarFront, Lightbulb } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { TripForm } from "@/components/trip-form.tsx";
import { Card, PageHeader, Skeleton } from "@/components/ui.tsx";
import { requireUser } from "@/lib/session.ts";

export const metadata: Metadata = { title: "Offer a ride" };

export default function NewTripPage() {
  return (
    <>
      <PageHeader
        icon={<CarFront className="size-6" />}
        title="Offer a ride"
        description="Search for your pickup and drop-off, or click them on the map."
      />
      <Suspense fallback={<Skeleton className="h-[560px]" />}>
        <SignedInForm />
      </Suspense>
      <p className="mt-4 flex items-start gap-2 text-sm text-stone-500">
        <Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-500" />
        Tip: a clear meeting point in the notes (like &ldquo;Gate 2, near the
        metro exit&rdquo;) gets more bookings.
      </p>
    </>
  );
}

async function SignedInForm() {
  await requireUser("/trips/new");
  return (
    <Card className="p-6">
      <TripForm />
    </Card>
  );
}
