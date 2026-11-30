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

## Where Cresva's implementation differs

Cresva's storefront API (`https://cresva.ai/api/storefront/<brand id>`) is the
only implementation of OSP today, and it does not yet match this draft in the
places below (checked against the deployed code on 2026-12-01). Until the two
are reconciled, an agent talking to a Cresva storefront should follow the
implementation column.

| Area | This draft | Cresva's implementation |
|------|-----------|--------------------------|
| Paths | Endpoints relative to a base URL | Under the discovery document's `storefront_url`; `/health` and `/trust/compare` take no brand |
| Discovery document | `storefront`, `endpoints`, `trust` and `auth` objects; `capabilities` as booleans; `rate_limits` per minute and per day | Flat `storefront_url`, `brand_id`, `brand_name`; `capabilities` as an array of names; `supported_currencies`; `rate_limits` as `public`, `authenticated` and `anonymous` strings; no `endpoints`, `trust` or `auth` object |
| Authentication | Every product endpoint requires a Bearer key and answers 401 without one | A Bearer key for that brand is accepted; without one, reads fall back to a per-IP anonymous limit; an invalid key is 401 and another brand's key 403 |
| Recommendations | `GET /recommend/{id}` | `GET /recommend?product_id={id}` |
| Compare | `POST /compare`, `product_ids`, 2 to 10 | `GET /compare?ids=`, 2 to 5 |
| Bundles | `GET /bundles/{id}` | No single-bundle route; `GET /bundles` and `GET /bundles/for-product/{productId}` |
| Negotiation states | pending, proposed, counter, accepted, rejected, expired | active, accepted, rejected, expired, withdrawn; replies `counter_offer` and `inquiry_response` |
| Negotiation request | No `action` on initiate | `action` is required (`initiate`, `counter`, `accept`, `reject`, `withdraw`, `inquire`), with `agent.session_id` |
| Negotiation timeout | 30 minutes by default | 60 minutes by default |
| Price hold | `duration_minutes`, default 30, up to 1440 | `hold_minutes`, default 15, 1 to 30 |
| Transaction states | created, pending, paid, completed, cancelled, failed, disputed, resolved | created, confirmed, paid, fulfilling, completed, cancelled, refunded, disputed |
| Create transaction | `shipping`, `payment.token`, required `idempotency_key` | `items`, `buyer.session_id` and `currency`; no idempotency key is read |
| Disputes | `POST /transactions/{id}/dispute` with categories and `requested_by` | Only `POST /transactions/{id}/confirmation-window/dispute`; dispute states open, investigating, resolved for buyer, resolved for seller, closed |
| Trust score | 0.0 to 1.0, five weighted inputs | 0 to 100, seven weighted components; components with no measurement are left out and the rest re-weighted |
| Trust tiers | new, verified, trusted, premium | platinum (90 and above), gold (75), silver (60), bronze (40); below 40 is unrated |
| Trust compare | `?entities=` | `?brands=`, up to 5 |
| Feedback | `rating` 1 to 5 with `categories`; summary at `GET /feedback/summary` | `ratings` for product accuracy, fulfillment speed, packaging quality and overall satisfaction, plus `agent_platform` and `issues`, with a secret key; summary at `GET /feedback` |

## Reference Implementations

- Working examples are available in the [`/examples`](../examples) directory
- Full API documentation is available at [developers.cresva.ai](https://developers.cresva.ai)
