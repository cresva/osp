# 0003 — Certification verifier returns lookup-only data, not signed JWTs

- **Status:** Accepted (2026-04-30) — superseded target: v2

## Context

ACP defines a Trust Score that brands earn through real signals
(transactions, fulfillment, disputes). The natural distribution mechanism is
signed certificates that any agent can verify cryptographically without
calling Cresva's API. Real signing requires key management, JWKS hosting,
key rotation, revocation infrastructure, and operational tooling we don't
yet have.

## Decision

For v0, the public certification verifier
(`/api/agent-commerce/certification/verify/[id]`) returns the latest trust
score data via a database lookup. Every response includes
`verification_method: "lookup"` to signal honestly that this is not
cryptographically signed. The data shape (`tier`, `score`, `components`,
`badges`, `expires_at`) matches what a signed cert will eventually contain.

## Consequences

- Verifying a certificate requires a network round-trip to Cresva's API.
  Agents cannot offline-verify.
- We get to ship the protocol surface and start collecting design-partner
  feedback before investing in signing infrastructure.
- The eventual move to signed JWTs (v2) is a non-breaking additive change —
  `verification_method: "signed"` becomes possible alongside `"lookup"`.
