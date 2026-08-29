# Security Policy

## Overview

ACP is currently v3.0 in preview. This document covers responsible disclosure
for the protocol specification and Cresva's reference implementations
(`@cresva/sdk`, `@cresva/acp-mcp`, and the public `api.cresva.ai` endpoints).
Third-party storefronts implementing ACP are out of scope for our security
team — those should be reported to the brand operating the storefront.

## Supported Versions

| Component                                | Version  | Supported |
| ---------------------------------------- | -------- | --------- |
| ACP Specification                        | 3.0      | ✓         |
| `@cresva/acp-mcp`                        | 0.1.x    | ✓         |
| `@cresva/sdk`                            | 0.1.x    | ✓         |
| Cresva Storefront API (`api.cresva.ai`)  | current  | ✓         |

## Reporting a Vulnerability

- Email: **security@cresva.ai**
- Expect acknowledgment within **72 hours**.
- Initial triage within **14 days**.
- Coordinated disclosure for High/Critical issues within **90 days**.
- We don't currently run a paid bug bounty program, but we credit researchers
  in security advisories at their discretion.
- For sensitive reports, request our PGP public key via the same email. PGP
  support is being added incrementally.

## In Scope

- Vulnerabilities in the ACP specification itself (e.g., protocol-level
  attacks, ambiguous semantics that lead to unsafe implementations).
- Vulnerabilities in `@cresva/sdk` and `@cresva/acp-mcp` packages on npm.
- Vulnerabilities in the public `api.cresva.ai` endpoints (e.g.,
  authentication bypass, IDOR, injection, etc.).
- Cryptographic issues in any signing or verification logic (currently
  lookup-only — JWT signing arrives in v2).

## Out of Scope

- Storefronts run by third-party brands implementing ACP — report to the
  brand directly.
- Vulnerabilities in upstream dependencies — file with the dependency
  project; we'll pick up patches as they ship.
- Theoretical attacks without a working proof of concept.
- Denial-of-service against demo brands or rate-limited public endpoints.
- Social engineering, physical attacks, or attacks requiring privileged
  network position.
- Issues in beta features explicitly marked "preview" in our docs. We
  welcome feedback but won't expedite fixes for these.

<a id="safe-harbor"></a>
## Safe Harbor

We will not pursue legal action against researchers who report in good faith,
follow this policy, and avoid privacy violations or service disruption.

<a id="pgp"></a>
## PGP

PGP support is being added incrementally. Until a public key is published
here, request one by emailing security@cresva.ai.
