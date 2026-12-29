# TripBuddy

TripBuddy creates flexible day-by-day travel ideas, budget guidance, and stay
suggestions. Create an account to save itineraries to your private trip history.

## Local setup

1. Install Node.js 22.12 or newer within major version 22.
2. Create a PostgreSQL database.
3. Copy `.env.example` to `.env`, set `DATABASE_URL`, and set a random
   `SESSION_SECRET` of at least 32 characters.
4. Install dependencies and start the API and frontend:

```sh
npm ci
npm run dev:server
npm run dev
```

The API creates the required database tables at startup. The Vite dev server
proxies `/api` requests to the local API on port 3001.

Passwords are hashed with bcrypt before storage. Sessions use HTTP-only,
SameSite cookies; trip records are scoped to their account. The application
does not store plaintext passwords or migrate old demo-account credentials.

## Import a browser-saved trip

After creating a secure account or signing in, opt in to import the latest
itinerary saved in this browser. The previous demo application retained only
the current browser's latest itinerary, not an account-linked trip archive.
Legacy passwords and demo accounts are not imported.

## Deploy on Render's free web plan

`render.yaml` configures a free Render web service. Supply `DATABASE_URL` from
a free PostgreSQL provider such as Neon when Render prompts for it, then create
the service from the GitHub repository. The web service creates/updates its
schema at startup.

Render's free web services sleep after 15 minutes without traffic, so the first
request after idle can take about a minute. Render Free Postgres expires after
30 days; this setup uses the free PostgreSQL provider you choose for
`DATABASE_URL` so that Render's database expiry does not remove trip history.
Free database and hosting plans have provider-specific storage, bandwidth, and
availability limits and should not be used for production-critical data.

## Itinerary generation

The planner creates a general starter itinerary without external API setup. To
use Gemini, configure the existing `VITE_GEMINI_API_KEY` locally. `VITE_*`
values are exposed to the browser: do not add a private Gemini key to a public
deployment. A server-side AI proxy is required to keep that key secret.

## Checks

```sh
npm test
npm run lint
npm run build
```
