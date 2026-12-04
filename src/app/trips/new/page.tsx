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
        title="Offer a ride"
        description="Search for your pickup and drop-off, or click them on the map."
      />
      <Suspense fallback={<Skeleton className="h-[520px]" />}>
        <SignedInForm />
      </Suspense>
    </>
  );
}

async function SignedInForm() {
  await requireUser("/trips/new");
  return (
    <Card>
      <TripForm />
    </Card>
  );
}
