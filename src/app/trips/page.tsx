import { CarFront, SearchX } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { TripCard } from "@/components/trip-card.tsx";
import { TripSearchForm } from "@/components/trip-search-form.tsx";
import { TripsMap } from "@/components/trips-map.tsx";
import {
  Card,
  EmptyState,
  LinkButton,
  PageHeader,
  Skeleton,
} from "@/components/ui.tsx";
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
        action={
          <LinkButton href="/trips/new" variant="dark">
            <CarFront className="size-4" /> Offer a ride
          </LinkButton>
        }
      />
      <Suspense
        fallback={
          <div className="flex flex-col gap-6">
            <Skeleton className="h-56" />
            <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
              <div className="flex flex-col gap-3">
                <Skeleton className="h-36" />
                <Skeleton className="h-36" />
              </div>
              <Skeleton className="h-[480px]" />
            </div>
          </div>
        }
      >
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
  const filtered = Boolean(from || to || date || seats > 1);
  return (
    <div className="flex flex-col gap-6">
      <Card className="p-6">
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
          <div className="flex items-center justify-between text-sm">
            <p className="font-medium text-stone-700">
              {trips.length} ride{trips.length === 1 ? "" : "s"}{" "}
              {filtered ? "match" : "available"}
            </p>
            {filtered && (
              <a href="/trips" className="text-emerald-800 hover:underline">
                Clear filters
              </a>
            )}
          </div>
          {trips.length === 0 ? (
            <EmptyState
              icon={<SearchX className="size-6" />}
              title={
                filtered ? "No rides match your search" : "No upcoming rides"
              }
              description={
                filtered
                  ? `Try a wider radius than ${radius} km, another day, or fewer seats.`
                  : "Check back soon, or offer the ride yourself."
              }
              action={
                <LinkButton href="/trips/new" variant="secondary">
                  Offer this ride
                </LinkButton>
              }
            />
          ) : (
            trips.map((trip) => <TripCard key={trip.id} trip={trip} />)
          )}
        </div>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <TripsMap trips={trips} search={pins} className="h-[480px]" />
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-500">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-emerald-600" /> Pickup
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-red-600" /> Drop-off
            </span>
            {pins.length > 0 && (
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-blue-600" /> Your
                search
              </span>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
