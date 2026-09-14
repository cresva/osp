# OSP Protocol Specification

**Version**: 3.0
**Status**: Published draft
**Last Updated**: 2026-08-29

## Overview

This directory contains the full Open Storefront Protocol (OSP) specification. OSP defines a structured interface for commerce between AI agents and storefronts, covering discovery, product search, negotiation, transactions, and trust.

## Version History

| Version | Date | Status | Changes |
|---------|------|--------|---------|
| 1.0 | 2025-09-01 | Superseded | Initial specification: discovery, products, transactions |
| 2.0 | 2026-02-15 | Superseded | Added negotiation protocol, federated trust system, escrow mechanics, structured agent queries |
| 3.0 | 2026-08-29 | Published draft | Removed escrow mechanics (the `escrow` capability, the `escrowed` transaction state, and the `escrow/release` and `escrow/dispute` endpoints) and the "Extended escrow" trust-tier capability. Cresva does not hold, receive, route, finance, insure, or pay out funds; it facilitates discovery, negotiation, and order handoff, and the buyer pays the storefront directly on the storefront's own payment rails. Disputes are now raised directly via `POST /transactions/{id}/dispute` and resolved without any fund release, freeze, or distribution by Cresva. Added an OPTIONAL, status-only confirmation window (`confirmation_window.status`: `pending_confirmation` / `confirmed` / `disputed`, via `POST /transactions/{id}/confirmation-window/confirm` and `.../dispute`) as a release-timing status a storefront may offer, replacing what escrow used to gesture at without any fund custody. Breaking change for any implementer that declared `capabilities.escrow: true` or called the removed escrow endpoints. |

## Specification Status

OSP v3.0 is a **published draft**, written and maintained by Cresva, Inc. The specification is stable and suitable for implementation. Breaking changes are not expected but remain possible based on implementer feedback.

The vocabulary here used to be W3C's: v2.0 was labelled a "Candidate Recommendation", with a ladder ending in "Standard". That was borrowed language. OSP is not on a standards track at the W3C or at any other standards body, and no body has reviewed or endorsed it, so a stage name from that process described a status this document does not hold. The ladder below is this project's own and says only what its author controls.

Status definitions:

- **Working draft** - early stage, significant changes expected
- **Published draft** - stable, suitable for implementation, minor changes possible
- **Frozen** - no further changes; breaking changes require a new major version

## Specification Documents

| Document | Description |
|----------|-------------|
| [Discovery](./discovery.md) | Storefront discovery via `/.well-known/osp.json` |
| [Products](./products.md) | Product listing, search, and structured agent queries |
| [Negotiation](./negotiation.md) | Price negotiation, offers, bundles, and price holds |
| [Transactions](./transactions.md) | Transaction lifecycle and dispute resolution |
| [Trust](./trust.md) | Federated trust scoring, tiers, and feedback |

## How to Read the Spec

Each specification document follows a consistent structure:

1. **Overview** - What the component does and why it exists
2. **Endpoints** - HTTP methods, paths, and descriptions
3. **Schemas** - JSON object definitions with field types and requirements
4. **State Machines** - For stateful components (negotiation, transactions)
5. **Examples** - Request/response pairs for each endpoint
6. **Requirements** - MUST/SHOULD/MAY statements per RFC 2119

## Conventions

The key words "MUST", "MUST NOT", "REQUIRED", "SHALL", "SHALL NOT", "SHOULD", "SHOULD NOT", "RECOMMENDED", "MAY", and "OPTIONAL" in these documents are to be interpreted as described in [RFC 2119](https://www.ietf.org/rfc/rfc2119.txt).

All request and response bodies use JSON (`application/json`). All timestamps use ISO 8601 format in UTC. All monetary values are represented as strings with two decimal places (e.g., `"49.99"`).

## Implementer Notes

- The discovery document (`/.well-known/osp.json`) is the entry point for all OSP interactions
- Storefronts are not required to implement all endpoints; the discovery document declares supported capabilities
- All endpoints that modify state MUST be idempotent when called with the same idempotency key
- Rate limits are declared in the discovery document and enforced per-agent

## Reference Implementations

- Working examples are available in the [`/examples`](../examples) directory
- Full API documentation is available at [developers.cresva.ai](https://developers.cresva.ai)
