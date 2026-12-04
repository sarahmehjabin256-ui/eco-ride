# Eco-Ride

Trip management and carpooling web app. Drivers publish rides with empty seats, riders find rides near them on a map and book seats.

## Features

- **Accounts**: sign up, sign in and sign out. Sessions are kept in an `httpOnly` cookie.
- **Secure password storage**: passwords are hashed with PBKDF2-HMAC-SHA256, using a random 16-byte salt per user and 600,000 iterations. Hashes are compared in constant time, and older hashes are upgraded when the user next signs in. Session tokens are stored only as SHA-256 digests.
- **Maps**: Leaflet with OpenStreetMap tiles. Places are found through OpenStreetMap's Nominatim search, or by clicking the map (the address is filled in by reverse geocoding).
- **Trips**: offer a ride with pickup, drop-off, departure time, seats, price and notes. Search by pickup or drop-off radius, day and number of seats.
- **Bookings**: seat counts are checked inside a database transaction, so a ride can't be overbooked. Riders can cancel bookings. Drivers can cancel rides, which cancels every booking on them.
- **Dashboard**: upcoming rides you drive, seats you've booked, and your history.

## Demo accounts

When the database is empty, the app adds three demo users and a few upcoming rides around Delhi NCR. The sign-in page lists these users, and one click signs you in as any of them.

| Email | Password | Role |
| --- | --- | --- |
| asha@demo.ecoride.test | `ecoride123` | Driver with upcoming rides |
| ravi@demo.ecoride.test | `ecoride123` | Rider with a booking |
| meera@demo.ecoride.test | `ecoride123` | Driver offering a free ride |

Demo rides are dated from the day they were seeded. To start over with fresh dates, run `npm run seed -- --reset`. For a real deployment, set `ECO_RIDE_DEMO=off`: this hides the panel and turns off one-click sign-in and seeding.

## Getting started

You need Node.js 24 or later. The app uses the built-in `node:sqlite` module, so there is no database server to install.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Data is stored in `data/eco-ride.db`. Set `DATABASE_PATH` to store it somewhere else.

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` / `npm start` | Make a production build and run it |
| `npm test` | Run the unit tests (Node's built-in test runner) |
| `npm run typecheck` | Check types with TypeScript |
| `npm run lint` | Lint and check formatting with Biome |
| `npm run seed` | Add the demo data (`-- --reset` wipes all data first) |

## Tech stack

Next.js 16 (App Router, Cache Components, Server Actions), React 19, Tailwind CSS 4, SQLite via `node:sqlite`, Leaflet with OpenStreetMap.

## Project layout

```
src/app/            routes: /, /trips, /trips/new, /trips/[id], /dashboard, /login, /signup
src/app/actions/    server actions for auth and trips (each one checks the session again)
src/components/     UI, including the Leaflet map and the place picker
src/lib/            data layer: db, password hashing, users and sessions, trips, validation
src/lib/__tests__/  unit tests
scripts/seed.ts     seeds the demo data
```

## Notes

- Nominatim's usage policy allows only occasional lookups, so search runs when you press **Search** and there is no autocomplete. For heavy traffic, run your own geocoder or use a commercial one.
- Distances are straight-line distances, not road routes.
- Prices are shown in INR. Set `NEXT_PUBLIC_CURRENCY` to use a different currency.
