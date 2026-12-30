# MARVIC Hospitality

Dedicated guesthouse website and operations platform for MARVIC Guesthouse, Gbetsile, Greater Accra, Ghana.

Production URL: https://marvic-hospitality.onrender.com

## Product scope

- Guest-facing website and room enquiry / availability flow
- Room categories, ten-room property configuration and housekeeping
- Reservation requests, temporary room holds and manual Mobile Money verification
- Front desk guest records and booking status
- Bar product catalogue, POS sales, inventory movements and cashier shift reconciliation
- Staff accounts, role-based access and account-specific Daylight / Night appearance
- Expense requests and approval
- Verified revenue and operational reports
- Owner-controlled full property data export and audit trail

## Architecture

- Next.js application with server-side API routes
- PostgreSQL database dedicated to Marvic
- Prisma data layer
- Render web service
- Neon PostgreSQL in Frankfurt
- No shared tenant model or shared guesthouse database

EKEME, if commissioned later, will be a separate installation with its own database, branding and frontend.

## Development and deployment

Node.js 22.16.0 is pinned in `.node-version`.

Build command:

```bash
npm install && npx prisma generate && npm run build
```

Start command:

```bash
npx prisma db push && npm start
```

Required environment variables are listed in `.env.example`. Never commit real environment values.

## Initial property setup

1. Set the first owner account using the one-time setup page at `/admin/setup`.
2. Sign in at `/admin/login`.
3. The application initializes ten room records automatically: Rooms 1–5 at GHS 200 per night and Rooms 6–10 at GHS 250 per night. The startup seed is idempotent and does not create guest or booking records.
4. In Rooms & Rates, update each room with owner-approved photographs, room descriptions, amenities and any later rate/category changes.
5. Add approved bar products and opening stock.
6. Add staff accounts and confirm their permissions.
7. Confirm the guesthouse Mobile Money instructions and booking policy before accepting live guest payments.

No sample guests, reservations, payments or bar stock are seeded. The ten room records are the actual property inventory configured from the agreed 5/5 rate split.

## Booking and payment safeguards

A guest reservation request creates a temporary pending hold. It is not confirmed until staff verify the full Mobile Money payment. Availability checks exclude active bookings and unexpired pending holds. Payment decisions and operational changes are audited.

## Privacy and security

- Passwords are hashed.
- Staff sessions are HTTP-only cookies.
- Admin pages and API routes require authentication and role checks.
- Owner and developer accounts have protected access.
- Public metadata contains no ChatGPT attribution or unnecessary tracking parameters.
- Owner export omits password hashes.

## Important deployment note

The current Render service is on the Free plan for initial build verification. Before using the platform for live guest operations, move it to an always-on paid Render plan and complete owner-approved property setup, operational testing, and backup policy review.
