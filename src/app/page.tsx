import {
  CarFront,
  Leaf,
  MapPinned,
  Search,
  ShieldCheck,
  Ticket,
  Users,
} from "lucide-react";
import { Suspense } from "react";
import { TripCard } from "@/components/trip-card.tsx";
import { TripSearchForm } from "@/components/trip-search-form.tsx";
import { TripsMap } from "@/components/trips-map.tsx";
import { Card, EmptyState, LinkButton, Skeleton } from "@/components/ui.tsx";
import { readDb } from "@/lib/server-db.ts";
import { impactStats, searchTrips } from "@/lib/trips.ts";

const STEPS = [
  {
    icon: MapPinned,
    title: "Pick your route",
    text: "Search a place or tap the map. We show rides that start and end near you.",
  },
  {
    icon: Ticket,
    title: "Book a seat",
    text: "See the driver, time and price up front. Cancel anytime before departure.",
  },
  {
    icon: Leaf,
    title: "Ride and save",
    text: "Split the cost and keep a car off the road. Every shared seat cuts CO₂.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-col gap-16">
      <section className="relative -mx-4 -mt-8 overflow-hidden px-4 pt-10 pb-4 sm:-mt-10 sm:pt-16">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_30rem_at_10%_-10%,theme(colors.emerald.100),transparent),radial-gradient(40rem_20rem_at_110%_10%,theme(colors.sky.100),transparent)]"
        />
        <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
          <div className="flex flex-col gap-6">
            <p className="flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-white/70 px-3 py-1 text-sm font-medium text-emerald-800 backdrop-blur">
              <Leaf className="size-4" /> Fewer cars. Shared costs.
            </p>
            <h1 className="text-4xl font-semibold tracking-tight text-balance text-stone-900 sm:text-6xl">
              Share the ride you&apos;re{" "}
              <span className="text-emerald-700">already taking.</span>
            </h1>
            <p className="max-w-xl text-lg text-pretty text-stone-600">
              Eco-Ride connects drivers with empty seats to riders headed the
              same way. Publish a trip in a minute, or find one near you on the
              map.
            </p>
            <div className="flex flex-wrap gap-3">
              <LinkButton href="/trips" className="px-5 py-3">
                <Search className="size-4" /> Find a ride
              </LinkButton>
              <LinkButton
                href="/trips/new"
                variant="dark"
                className="px-5 py-3"
              >
                <CarFront className="size-4" /> Offer a ride
              </LinkButton>
            </div>
            <Suspense fallback={<div className="h-14" />}>
              <ImpactStrip />
            </Suspense>
          </div>
          <Card className="p-6 shadow-xl shadow-stone-900/5">
            <h2 className="mb-1 text-lg font-semibold">Where are you going?</h2>
            <p className="mb-5 text-sm text-stone-500">
              Leave anything blank to see every ride.
            </p>
            <TripSearchForm
              from={null}
              to={null}
              date=""
              seats={1}
              radius={10}
              compact
            />
          </Card>
        </div>
      </section>

      <section>
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              Upcoming rides
            </h2>
            <p className="text-stone-600">Leaving soon, with seats to spare.</p>
          </div>
          <LinkButton href="/trips" variant="secondary">
            See all
          </LinkButton>
        </div>
        <Suspense
          fallback={
            <div className="grid gap-4 lg:grid-cols-2">
              <Skeleton className="h-96" />
              <div className="grid gap-3">
                <Skeleton className="h-36" />
                <Skeleton className="h-36" />
              </div>
            </div>
          }
        >
          <UpcomingRides />
        </Suspense>
      </section>

      <section>
        <h2 className="mb-6 text-center text-2xl font-semibold tracking-tight">
          How it works
        </h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title}>
              <Card className="h-full">
                <div className="mb-4 flex items-center gap-3">
                  <span className="grid size-11 place-items-center rounded-xl bg-emerald-100 text-emerald-700">
                    <Icon className="size-5" />
                  </span>
                  <span className="text-sm font-medium text-stone-400">
                    Step {i + 1}
                  </span>
                </div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-stone-600">{text}</p>
              </Card>
            </li>
          ))}
        </ol>
        <p className="mt-6 flex items-center justify-center gap-2 text-sm text-stone-500">
          <ShieldCheck className="size-4 text-emerald-700" /> Passwords are
          salted and hashed with PBKDF2-SHA256. Sessions are httpOnly.
        </p>
      </section>
    </div>
  );
}

async function ImpactStrip() {
  const impact = impactStats(await readDb());
  if (impact.seatsShared === 0) return null;
  const stats = [
    { icon: Users, value: impact.seatsShared, label: "seats shared" },
    {
      icon: MapPinned,
      value: Math.round(impact.sharedKm),
      label: "km carpooled",
    },
    {
      icon: Leaf,
      value: `${Math.round(impact.co2Kg)} kg`,
      label: "CO₂ avoided",
    },
  ];
  return (
    <dl className="flex flex-wrap gap-x-8 gap-y-3 pt-2">
      {stats.map(({ icon: Icon, value, label }) => (
        <div key={label} className="flex items-center gap-2.5">
          <Icon className="size-5 text-emerald-700" />
          <div>
            <dt className="sr-only">{label}</dt>
            <dd className="text-xl leading-none font-semibold tabular-nums">
              {value}
            </dd>
            <span className="text-xs text-stone-500">{label}</span>
          </div>
        </div>
      ))}
    </dl>
  );
}

async function UpcomingRides() {
  const trips = searchTrips(await readDb()).slice(0, 6);
  if (trips.length === 0) {
    return (
      <EmptyState
        icon={<CarFront className="size-6" />}
        title="No rides yet"
        description="Be the first to offer a ride. It takes a minute."
        action={<LinkButton href="/trips/new">Offer a ride</LinkButton>}
      />
    );
  }
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <TripsMap trips={trips} className="h-96 lg:h-full lg:min-h-96" />
      <div className="grid gap-3">
        {trips.slice(0, 3).map((trip) => (
          <TripCard key={trip.id} trip={trip} />
        ))}
      </div>
    </div>
  );
}
