# ADR 0003: Self-Hosted Auth, Realtime, Push & Observability Stack

- **Status:** Accepted
- **Date:** 2026-11-28

## Context

Replacing Firebase Auth, Firestore realtime, FCM, Crashlytics, Analytics, and Remote Config requires equivalent security, lifecycle, and observability guarantees.

## Decision

- **Auth:** Short-lived JWT access tokens (`jose`, HS256) + rotating refresh tokens hashed (HMAC-SHA256) per device `Session` with family-wide revocation on reuse detection. Google and Apple ID tokens are verified server-side against provider JWKS.
- **Realtime:** Authenticated `/ws` WebSocket endpoint backed by Redis pub/sub (`RealtimePubSub`), triggering `queryClient.setQueryData` / `invalidateQueries` on mobile.
- **Storage:** S3-compatible presigned PUT/GET URLs (MinIO locally) with confirm workflow and orphan cleanup jobs.
- **Push:** `expo-notifications` tokens registered via `/api/v1/devices` and dispatched via `expo-server-sdk`.
- **Telemetry:** Sentry (`@sentry/node` + `@sentry/react-native`) correlated by `x-request-id`, plus consent-gated PostHog analytics.
