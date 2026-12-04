import type { Metadata } from "next";
import { Suspense } from "react";
import { TripCard } from "@/components/trip-card.tsx";
import { TripSearchForm } from "@/components/trip-search-form.tsx";
import { TripsMap } from "@/components/trips-map.tsx";
import { Card, LinkButton, PageHeader, Skeleton } from "@/components/ui.tsx";
import { parseTripSearch } from "@/lib/search-params.ts";
import { readDb } from "@/lib/server-db.ts";
import { searchTrips } from "@/lib/trips.ts";

export const metadata: Metadata = { title: "Find a ride" };

export default function TripsPage({ searchParams }: PageProps<"/trips">) {
  return (
    <>
      <PageHeader
        title="Find a ride"
        description="Search by pickup, drop-off or day. Leave a field empty to see everything."
        action={<LinkButton href="/trips/new">Offer a ride</LinkButton>}
      />
      <Suspense fallback={<Skeleton className="h-[600px]" />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Results({
  searchParams,
}: {
  searchParams: PageProps<"/trips">["searchParams"];
}) {
  const { from, to, seats, radius, date, search } = parseTripSearch(
    await searchParams,
  );
  const trips = searchTrips(await readDb(), search);
  const pins = [from, to].filter((p) => p !== null);
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <TripSearchForm
          key={JSON.stringify([from, to, seats, radius, date])}
          from={from}
          to={to}
          seats={seats}
          radius={radius}
          date={date}
        />
      </Card>
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <div className="flex flex-col gap-3">
          <p className="text-sm text-stone-600">
            {trips.length} ride{trips.length === 1 ? "" : "s"} found
          </p>
          {trips.length === 0 ? (
            <Card className="text-stone-600">
              No rides match. Try a wider radius, another day, or{" "}
              <a
                href="/trips/new"
                className="font-medium text-emerald-800 hover:underline"
              >
                offer this ride yourself
              </a>
              .
            </Card>
          ) : (
            trips.map((trip) => <TripCard key={trip.id} trip={trip} />)
          )}
        </div>
        <div className="lg:sticky lg:top-20 lg:self-start">
          <TripsMap trips={trips} search={pins} className="h-[480px]" />
        </div>
      </div>
    </div>
  );
}
