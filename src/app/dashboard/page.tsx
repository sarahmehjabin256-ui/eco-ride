import {
  CarFront,
  History,
  LayoutDashboard,
  Leaf,
  MapPinned,
  Search,
  Ticket,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { cancelBookingAction } from "@/app/actions/trips.ts";
import { ActionButton } from "@/components/action-button.tsx";
import { TripCard } from "@/components/trip-card.tsx";
import {
  Badge,
  Card,
  EmptyState,
  LinkButton,
  PageHeader,
  Skeleton,
} from "@/components/ui.tsx";
import { readDb } from "@/lib/server-db.ts";
import { requireUser } from "@/lib/session.ts";
import {
  impactStats,
  listDriverTrips,
  listRiderBookings,
  type Trip,
} from "@/lib/trips.ts";

export const metadata: Metadata = { title: "My rides" };

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        icon={<LayoutDashboard className="size-6" />}
        title="My rides"
        description="Rides you're driving and seats you've booked."
        action={
          <div className="flex gap-2">
            <LinkButton href="/trips" variant="secondary">
              <Search className="size-4" /> Find
            </LinkButton>
            <LinkButton href="/trips/new">
              <CarFront className="size-4" /> Offer a ride
            </LinkButton>
          </div>
        }
      />
      <Suspense
        fallback={
          <div className="flex flex-col gap-8">
            <Skeleton className="h-28" />
            <div className="grid gap-6 lg:grid-cols-2">
              <Skeleton className="h-64" />
              <Skeleton className="h-64" />
            </div>
          </div>
        }
      >
        <Dashboard />
      </Suspense>
    </>
  );
}

const isUpcoming = (trip: Trip) =>
  trip.status === "active" && new Date(trip.departureAt).getTime() > Date.now();

async function Dashboard() {
  const user = await requireUser("/dashboard");
  const db = await readDb();
  const driving = listDriverTrips(db, user.id);
  const bookings = listRiderBookings(db, user.id);
  const impact = impactStats(db, user.id);
  const upcomingDriving = driving.filter(isUpcoming).reverse();
  const upcomingBookings = bookings
    .filter((b) => b.status === "confirmed" && isUpcoming(b.trip))
    .sort((a, b) => a.trip.departureAt.localeCompare(b.trip.departureAt));
  const history = [
    ...driving
      .filter((t) => !isUpcoming(t))
      .map((trip) => ({ trip, role: "Driver" as const })),
    ...bookings
      .filter((b) => !(b.status === "confirmed" && isUpcoming(b.trip)))
      .map((b) => ({
        trip: b.trip,
        role:
          b.status === "cancelled"
            ? ("Booking cancelled" as const)
            : ("Rider" as const),
      })),
  ].sort((a, b) => b.trip.departureAt.localeCompare(a.trip.departureAt));

  const stats = [
    {
      icon: CarFront,
      label: "Upcoming as driver",
      value: upcomingDriving.length,
    },
    {
      icon: Ticket,
      label: "Upcoming as rider",
      value: upcomingBookings.length,
    },
    { icon: MapPinned, label: "Km shared", value: Math.round(impact.sharedKm) },
    {
      icon: Leaf,
      label: "CO₂ avoided",
      value: `${impact.co2Kg.toFixed(1)} kg`,
    },
  ];

  return (
    <div className="flex flex-col gap-10">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ icon: Icon, label, value }) => (
          <Card key={label} className="flex items-center gap-3 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
              <Icon className="size-5" />
            </span>
            <div>
              <dd className="text-xl font-semibold tabular-nums">{value}</dd>
              <dt className="text-xs text-stone-500">{label}</dt>
            </div>
          </Card>
        ))}
      </dl>

      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
            <CarFront className="size-5 text-stone-500" /> Driving
          </h2>
          <div className="flex flex-col gap-3">
            {upcomingDriving.length === 0 ? (
              <EmptyState
                icon={<CarFront className="size-6" />}
                title="No upcoming rides"
                description="Got empty seats on a trip? Share them."
                action={<LinkButton href="/trips/new">Offer a ride</LinkButton>}
              />
            ) : (
              upcomingDriving.map((trip) => {
                const booked = trip.seatsTotal - trip.seatsLeft;
                return (
                  <TripCard key={trip.id} trip={trip}>
                    <div className="flex items-center gap-2 text-sm text-stone-600">
                      <Users className="size-4" />
                      {booked === 0
                        ? "No riders yet"
                        : `${booked} of ${trip.seatsTotal} seats booked`}
                    </div>
                  </TripCard>
                );
              })
            )}
          </div>
        </section>
        <section>
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
            <Ticket className="size-5 text-stone-500" /> Riding
          </h2>
          <div className="flex flex-col gap-3">
            {upcomingBookings.length === 0 ? (
              <EmptyState
                icon={<Ticket className="size-6" />}
                title="No upcoming bookings"
                description="Find someone heading your way."
                action={<LinkButton href="/trips">Find a ride</LinkButton>}
              />
            ) : (
              upcomingBookings.map((b) => (
                <TripCard key={b.id} trip={b.trip}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2 text-stone-600">
                      <Ticket className="size-4" />
                      {b.seats} seat{b.seats === 1 ? "" : "s"} booked
                    </span>
                    <ActionButton
                      action={cancelBookingAction}
                      fields={{ bookingId: b.id }}
                      label="Cancel"
                      pendingLabel="Cancelling…"
                      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-medium text-red-700 transition hover:bg-red-50"
                      confirm={{
                        title: "Cancel your booking?",
                        description: "Your seat goes back to other riders.",
                        confirmLabel: "Cancel booking",
                      }}
                    />
                  </div>
                </TripCard>
              ))
            )}
          </div>
        </section>
      </div>

      {history.length > 0 && (
        <section>
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
            <History className="size-5 text-stone-500" /> Past and cancelled
          </h2>
          <div className="grid gap-3 opacity-90 sm:grid-cols-2 lg:grid-cols-3">
            {history.map(({ trip, role }) => (
              <TripCard key={`${role}-${trip.id}`} trip={trip}>
                <Badge
                  tone={
                    role === "Booking cancelled"
                      ? "red"
                      : role === "Driver"
                        ? "sky"
                        : "stone"
                  }
                >
                  {role}
                </Badge>
              </TripCard>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
