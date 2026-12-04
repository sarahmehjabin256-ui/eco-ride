import type { Metadata } from "next";
import { Suspense } from "react";
import { cancelBookingAction } from "@/app/actions/trips.ts";
import { ActionButton } from "@/components/action-button.tsx";
import { TripCard } from "@/components/trip-card.tsx";
import { Card, LinkButton, PageHeader, Skeleton } from "@/components/ui.tsx";
import { readDb } from "@/lib/server-db.ts";
import { requireUser } from "@/lib/session.ts";
import { listDriverTrips, listRiderBookings, type Trip } from "@/lib/trips.ts";

export const metadata: Metadata = { title: "My rides" };

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="My rides"
        description="Rides you're driving and seats you've booked."
        action={<LinkButton href="/trips/new">Offer a ride</LinkButton>}
      />
      <Suspense
        fallback={
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-64" />
            <Skeleton className="h-64" />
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
  const upcomingDriving = driving.filter(isUpcoming).reverse();
  const upcomingBookings = bookings
    .filter((b) => b.status === "confirmed" && isUpcoming(b.trip))
    .sort((a, b) => a.trip.departureAt.localeCompare(b.trip.departureAt));
  const history = [
    ...driving
      .filter((t) => !isUpcoming(t))
      .map((trip) => ({ trip, role: "Driver" })),
    ...bookings
      .filter((b) => !(b.status === "confirmed" && isUpcoming(b.trip)))
      .map((b) => ({
        trip: b.trip,
        role: b.status === "cancelled" ? "Booking cancelled" : "Rider",
      })),
  ].sort((a, b) => b.trip.departureAt.localeCompare(a.trip.departureAt));

  return (
    <div className="flex flex-col gap-10">
      <p className="text-stone-600">
        Signed in as {user.name} ({user.email})
      </p>
      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-lg font-semibold">
            Driving ({upcomingDriving.length})
          </h2>
          <div className="flex flex-col gap-3">
            {upcomingDriving.length === 0 ? (
              <Card className="text-sm text-stone-600">
                No upcoming rides. Offer one to share your trip.
              </Card>
            ) : (
              upcomingDriving.map((trip) => (
                <TripCard key={trip.id} trip={trip}>
                  <span className="text-sm text-stone-600">
                    {trip.seatsTotal - trip.seatsLeft} of {trip.seatsTotal}{" "}
                    seats booked
                  </span>
                </TripCard>
              ))
            )}
          </div>
        </section>
        <section>
          <h2 className="mb-3 text-lg font-semibold">
            Riding ({upcomingBookings.length})
          </h2>
          <div className="flex flex-col gap-3">
            {upcomingBookings.length === 0 ? (
              <Card className="text-sm text-stone-600">
                No upcoming bookings.{" "}
                <a
                  href="/trips"
                  className="font-medium text-emerald-800 hover:underline"
                >
                  Find a ride
                </a>
              </Card>
            ) : (
              upcomingBookings.map((b) => (
                <TripCard key={b.id} trip={b.trip}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-stone-600">
                      {b.seats} seat{b.seats === 1 ? "" : "s"} booked
                    </span>
                    <ActionButton
                      action={cancelBookingAction}
                      fields={{ bookingId: b.id }}
                      label="Cancel booking"
                      pendingLabel="Cancelling…"
                      confirmText="Cancel your booking?"
                      className="text-red-700 hover:underline"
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
          <h2 className="mb-3 text-lg font-semibold">Past and cancelled</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {history.map(({ trip, role }) => (
              <TripCard key={`${role}-${trip.id}`} trip={trip}>
                <span className="text-xs text-stone-500">{role}</span>
              </TripCard>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
