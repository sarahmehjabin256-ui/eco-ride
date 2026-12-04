import { Suspense } from "react";
import { TripCard } from "@/components/trip-card.tsx";
import { TripSearchForm } from "@/components/trip-search-form.tsx";
import { TripsMap } from "@/components/trips-map.tsx";
import { Card, LinkButton, Skeleton } from "@/components/ui.tsx";
import { readDb } from "@/lib/server-db.ts";
import { searchTrips } from "@/lib/trips.ts";

export default function Home() {
  return (
    <div className="flex flex-col gap-10">
      <section className="grid items-center gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col gap-5">
          <p className="w-fit rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-800">
            Fewer cars. Shared costs.
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-stone-900 sm:text-5xl">
            Share the ride you&apos;re already taking.
          </h1>
          <p className="max-w-xl text-lg text-stone-600">
            Eco-Ride connects drivers with empty seats to riders headed the same
            way. Publish a trip in a minute, or find one near you on the map.
          </p>
          <div className="flex flex-wrap gap-3">
            <LinkButton href="/trips">Find a ride</LinkButton>
            <LinkButton
              href="/trips/new"
              className="bg-stone-900 hover:bg-stone-700"
            >
              Offer a ride
            </LinkButton>
          </div>
        </div>
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Where are you going?</h2>
          <TripSearchForm
            from={null}
            to={null}
            date=""
            seats={1}
            radius={10}
            compact
          />
        </Card>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Upcoming rides</h2>
        <Suspense
          fallback={
            <div className="grid gap-4 lg:grid-cols-2">
              <Skeleton className="h-80" />
              <Skeleton className="h-80" />
            </div>
          }
        >
          <UpcomingRides />
        </Suspense>
      </section>
    </div>
  );
}

async function UpcomingRides() {
  const trips = searchTrips(await readDb()).slice(0, 6);
  if (trips.length === 0) {
    return (
      <Card className="text-center text-stone-600">
        No rides published yet. Be the first to{" "}
        <a
          href="/trips/new"
          className="font-medium text-emerald-800 hover:underline"
        >
          offer one
        </a>
        .
      </Card>
    );
  }
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <TripsMap trips={trips} className="h-80 lg:h-full lg:min-h-80" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        {trips.slice(0, 4).map((trip) => (
          <TripCard key={trip.id} trip={trip} />
        ))}
      </div>
    </div>
  );
}
