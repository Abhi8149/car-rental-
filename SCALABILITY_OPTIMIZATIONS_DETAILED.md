# Scalability and Performance Optimization - Detailed Implementation Notes

This document explains every new line and block added in the latest optimization pass.

## 1) New Utility: API helpers
File: `lib/api-utils.ts`

### `PaginationParams` interface
- `page`: current page number from query params.
- `limit`: number of items per page after clamping.
- `skip`: MongoDB offset computed from page and limit.

### `parsePagination(searchParams)`
- Reads `page` and `limit` from URL search params.
- Uses `Math.max(1, ...)` to prevent page `0` or negatives.
- Clamps `limit` to `1..50` so one request cannot overload DB.
- Computes `skip = (page - 1) * limit`.

Why this helps:
- Prevents full-table reads.
- Adds stable, bounded query costs under high traffic.

### `withCacheHeaders(payload, maxAgeSeconds)`
- Returns `NextResponse.json(...)` with cache headers:
  - `max-age` for browser cache.
  - `s-maxage` for CDN/shared cache.
  - `stale-while-revalidate` for fast stale responses while background refresh runs.

Why this helps:
- Reduces repeated origin hits for popular read endpoints.

### `getClientIdentifier(request)`
- Reads `x-forwarded-for` first (CDN/proxy chains).
- Falls back to `x-real-ip`.
- Falls back to `unknown-client`.

Why this helps:
- Creates a stable key for per-client rate limiting.

---

## 2) New Utility: Token-bucket rate limiter
File: `lib/rate-limit.ts`

### `Bucket` interface
- `tokens`: currently available tokens.
- `lastRefillAt`: timestamp used to compute refill amount.

### `buckets` map
- In-memory storage keyed by route+client identifier.

### `refillBucket(...)`
- Computes elapsed time since last refill.
- Adds `elapsedSeconds * refillPerSecond` tokens.
- Caps at `capacity`.

### `consumeRateLimitToken(...)`
- Loads or initializes the bucket.
- Refills it.
- Rejects if `< 1 token`.
- Otherwise consumes 1 token and allows request.

Why this helps:
- Protects write endpoints from burst abuse.
- Stabilizes CPU/DB utilization during spikes.

Note:
- In-memory limiter is per-instance. For multi-instance global limiting, move this to Redis later.

---

## 3) Model and index improvements

### File: `models/User.ts`
New lines added:
- `locationPoint` in `IUser` interface as GeoJSON point:
  - `type: "Point"`
  - `coordinates: [lng, lat]`
- Schema field `locationPoint` with:
  - `type` enum restricted to `Point`.
  - numeric `coordinates` array.
- Indexes:
  - `UserSchema.index({ locationPoint: "2dsphere" })`
  - `UserSchema.index({ role: 1, createdAt: -1 })`

Why this helps:
- Enables MongoDB native geospatial queries (`$near`) at index speed.
- Makes owner lookups by role and newest records faster.

### File: `models/Car.ts`
New indexes:
- `{ ownerId: 1, createdAt: -1 }`
- `{ isAvailable: 1, createdAt: -1 }`
- `{ averageRating: -1, totalRatings: -1 }`

Why this helps:
- Faster owner dashboards, available-car lists, and best-rated sorts.

### File: `models/Booking.ts`
New compound indexes:
- `{ customerId: 1, status: 1, createdAt: -1 }`
- `{ ownerId: 1, status: 1, createdAt: -1 }`
- `{ carId: 1, createdAt: -1 }`

Why this helps:
- Speeds filtered booking lists for both customers and owners.

### File: `models/Review.ts`
New indexes:
- `{ carId: 1, createdAt: -1 }`
- unique `{ bookingId: 1 }`

Why this helps:
- Faster review list by car.
- DB-enforced protection against duplicate review submissions per booking.

---

## 4) Auth/register endpoint hardening
File: `app/api/auth/register/route.ts`

New imports:
- `getClientIdentifier`
- `consumeRateLimitToken`

New logic at function start:
- Builds key: `auth-register:${clientIp}`.
- Enforces low registration rate.
- Returns `429` with clear message when exceeded.

New persisted field:
- `locationPoint` written when owner location resolves.
- Coordinates saved as `[lng, lat]` (GeoJSON order).

Why this helps:
- Prevents bot-like registration floods.
- Makes new owner data immediately queryable by geospatial index.

---

## 5) Nearby owners endpoint rewrite (major)
File: `app/api/owners/nearby/route.ts`

### Imports and params
- Added `parsePagination`.
- Reads page/limit/skip in addition to radius/search.

### Query building changes
- `ownerQuery` starts with `{ role: "owner" }`.
- If `search` exists:
  - Adds `$or` regex match on `name` and `address`.
- If lat/lng valid:
  - Adds `locationPoint: { $near: { ... } }` with `$maxDistance` in meters.

### Read optimization
- Uses `Promise.all` for:
  - paginated owner list
  - total count
- Uses `.select(...)` to reduce document payload.
- Uses `.lean()` to avoid Mongoose document overhead.

### Car count optimization
- Replaced N+1 `countDocuments` per owner with single aggregation:
  - `$match` owner IDs
  - `$group` by ownerId with count
- Maps results into `carCountMap`.

### Response headers
- Adds:
  - `Cache-Control`
  - `X-Total-Count`
  - `X-Page`
  - `X-Limit`

Why this helps:
- Removes expensive in-memory distance loops.
- Moves location filtering to DB index.
- Prevents per-owner query explosion.
- Supports scalable pagination and cache-aware clients.

---

## 6) Cars list endpoint optimization
File: `app/api/cars/route.ts`

Added:
- Pagination parsing.
- `Promise.all` for data + total count.
- `.skip()/.limit()/.lean()` for bounded memory and CPU.
- Cache and pagination metadata headers.
- POST write rate limiting with 429 handling.

Why this helps:
- Predictable query cost.
- Lower latency at high concurrency.
- Better resilience against rapid create spam.

---

## 7) Bookings endpoint optimization
File: `app/api/bookings/route.ts`

Added:
- Pagination parsing.
- Parallelized `find` + `countDocuments`.
- `.lean()` usage for read path.
- Replaced `b.toObject()` with spread on lean objects.
- Response cache/pagination headers.
- POST rate limiter before DB work.

Why this helps:
- Faster booking list responses.
- Reduced object conversion overhead.
- Better protection on booking creation spikes.

---

## 8) Reviews endpoint optimization
File: `app/api/reviews/route.ts`

Added:
- Pagination parsing.
- Parallelized list + count.
- `.lean()` on list reads.
- Cache + metadata headers.
- POST rate limiter.

Why this helps:
- Faster review section rendering.
- Lower DB pressure on popular cars.
- Protects against review spam bursts.

---

## 9) Owner details endpoint optimization
File: `app/api/owners/[ownerId]/route.ts`

Added:
- `.lean()` for owner and cars queries.
- Sorted cars by newest.
- Cache header on response.

Why this helps:
- Lower serialization overhead.
- Faster owner profile page load.

---

## 10) Notifications endpoint optimization
File: `app/api/notifications/route.ts`

Added:
- GET pagination support with `page/limit`.
- Parallelized list + count.
- `.lean()` for lower overhead.
- Private cache headers + paging headers.
- PUT rate limiter.

Why this helps:
- Better handling for users with many notifications.
- Protects mass read-update loops.

---

## 11) Booking status endpoint protection
File: `app/api/bookings/[bookingId]/status/route.ts`

Added:
- Per-client rate limiting before auth/db operations.

Why this helps:
- Prevents accidental or malicious status-toggle storms.

---

## 12) Car details endpoint + mutations
File: `app/api/cars/[carId]/route.ts`

Added:
- `.lean()` on GET details.
- Short cache headers for GET.
- Rate limiting for PUT and DELETE.

Why this helps:
- Faster repeated car detail page loads.
- Safer mutation endpoints under load.

---

## 13) Upload endpoint protection
File: `app/api/upload/route.ts`

Added:
- Client-based rate limiting.
- Re-enabled auth check (`Unauthorized` if no session).

Why this helps:
- Prevents unauthenticated abuse and upload flood attacks.
- Reduces cloud bandwidth/storage cost spikes.

---

## Expected impact summary

1. Lower DB CPU and response latency:
- Geo-indexed nearby queries.
- Compound indexes for critical list paths.
- Lean and paginated reads.

2. Better horizontal scalability:
- Bounded page sizes.
- Cache-control headers for edge/shared cache behavior.

3. Better stability under burst traffic:
- Route-level rate limiting on write-heavy APIs.
- Reduced N+1 query patterns.

4. Better cost efficiency:
- Fewer redundant DB reads.
- Reduced upload abuse risk.

---

## Important operational notes

1. Build still fails due an existing unrelated issue:
- `/auth/login` uses `useSearchParams` without suspense boundary.
- This existed before this optimization pass.

2. Geo query data compatibility:
- New nearby search uses `locationPoint`.
- Newly registered owners now get this field automatically.
- Existing owner records without `locationPoint` may need migration to be discoverable in strict geo mode.

3. Rate limiter storage:
- Current limiter is in-memory and per-instance.
- For true global distributed limits, migrate to Redis/Upstash.

---

## Suggested next production steps

1. Add a one-time migration script to backfill `locationPoint` from legacy `location` for existing owners.
2. Replace in-memory limiter with Redis-backed limiter.
3. Add observability (p95 latency, error rate, DB slow query logs).
4. Fix `/auth/login` suspense build error for clean production builds.
