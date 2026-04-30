# 0002 — Storefront API routes bypass dashboard middleware

- **Status:** Accepted (2026-04-30)

## Context

Cresva's main application has a dashboard middleware stack (CSRF origin
check, session resolution, brand ownership, trial enforcement). These checks
are correct for browser-based dashboard traffic but block legitimate AI agent
and MCP/SDK clients that have no `Origin` header and authenticate via bearer
keys instead.

## Decision

All routes under `/api/storefront/*` are exempted from the dashboard
middleware's CSRF origin check. Authentication is enforced by the route
handlers themselves via a dedicated `authenticateStorefront` flow (bearer key
+ IP rate-limit fallback). The exempt list lives in a single shared module so
a unit test can pin it; expansions are reviewed as security-relevant changes.

## Consequences

- Storefront routes are reachable by non-browser clients (good — it's the
  whole point).
- Adding new exempt prefixes is a security-relevant change that triggers
  test failures and review.
- Real CSRF protection for storefront routes comes from the bearer-key auth,
  not Origin-checking.
