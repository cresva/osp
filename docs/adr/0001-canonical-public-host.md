# 0001 — Use `api.cresva.ai` as the canonical public host for OSP endpoints

- **Status:** Accepted (2026-04-30)

## Context

Cresva runs both a marketing/dashboard surface (`cresva.ai`, `app.cresva.ai`)
and a public API surface for OSP. Early implementations had OSP routes living
under `cresva.ai/api/storefront/...` because the routes were originally
internal-only. After Sprint A made the OSP surface public, we needed a
canonical host for the protocol that signals "this is for programmatic use,
not browsers."

## Decision

`api.cresva.ai` is the canonical public host for all OSP-related endpoints.
`cresva.ai/api/storefront/...` continues to work as an alias for backward
compatibility with prior internal integrations.

## Consequences

- New SDK and MCP packages default to `api.cresva.ai`.
- Documentation, manifests, and certifications self-reference the `api`
  subdomain.
- Future deprecation of the `cresva.ai/api` alias is signaled but not yet
  scheduled.
