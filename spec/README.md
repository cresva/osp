# OSP Protocol Specification

**Version**: 3.1
**Status**: Published draft
**Last Updated**: 2026-12-01

## Overview

This directory contains the full Open Storefront Protocol (OSP) specification. OSP defines a structured interface for commerce between AI agents and storefronts, covering discovery, product search, negotiation, transactions, and trust.

## Version History

| Version | Date | Status | Changes |
|---------|------|--------|---------|
| 1.0 | 2025-09-01 | Superseded | Initial specification: discovery, products, transactions |
| 2.0 | 2026-02-15 | Superseded | Added negotiation protocol, federated trust system, escrow mechanics, structured agent queries |
| 3.0 | 2026-08-29 | Superseded | Removed escrow mechanics (the `escrow` capability, the `escrowed` transaction state, and the `escrow/release` and `escrow/dispute` endpoints) and the "Extended escrow" trust-tier capability. Cresva does not hold, receive, route, finance, insure, or pay out funds; it facilitates discovery, negotiation, and order handoff, and the buyer pays the storefront directly on the storefront's own payment rails. Disputes are now raised directly via `POST /transactions/{id}/dispute` and resolved without any fund release, freeze, or distribution by Cresva. Added an OPTIONAL, status-only confirmation window (`confirmation_window.status`: `pending_confirmation` / `confirmed` / `disputed`, via `POST /transactions/{id}/confirmation-window/confirm` and `.../dispute`) as a release-timing status a storefront may offer, replacing what escrow used to gesture at without any fund custody. Breaking change for any implementer that declared `capabilities.escrow: true` or called the removed escrow endpoints. |
| 3.1 | 2026-12-01 | Published draft | Every statement reconciled with the deployed implementation, which is now the reference for the text. Paths, request and response field names, state names, limits, defaults, the discovery document, authentication, trust scoring and tiers all changed to match the code. See the [Changelog](#changelog) for each change. |

## Specification Status

OSP v3.1 is a **published draft**, written and maintained by Cresva, Inc. The specification is stable and suitable for implementation. Breaking changes are not expected but remain possible based on implementer feedback.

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

All request and response bodies use JSON (`application/json`). All timestamps use ISO 8601 format in UTC. Monetary amounts are JSON numbers in the currency named beside them (for example `"amount": 49.99, "currency": "USD"`); a storefront never converts between currencies. Where a product card carries a display string, it is in a separate `formatted` field.

Errors are JSON with an `error` member. Depending on the endpoint, `error` is either a sentence (`{"error": "Invalid productId"}`) or an object with a machine-readable `code` and a `message` (`{"error": {"code": "forbidden", "message": "Key does not match brand"}}`). Agents SHOULD accept both shapes.

## Implementer Notes

- The discovery document (`/.well-known/osp.json`) is the entry point for all OSP interactions. Its `storefront_url` is the base for every per-storefront endpoint.
- Storefronts are not required to implement all endpoints; the discovery document's `capabilities` list declares which of the capability-backed endpoints the storefront answers.
- No idempotency key is defined. Agents MUST NOT assume that repeating a state-changing request is safe.
- Rate limits are declared in the discovery document and enforced per key, per caller address when no key is sent, and per storefront overall. See [Discovery](./discovery.md#authentication-and-rate-limits).

## Changelog

### 3.1 (2026-12-01)

Each line names what 3.0 said and what 3.1 says. Every change brings the text into line with the deployed implementation.

1. **Paths.** 3.0: endpoints relative to an unspecified base. 3.1: every per-storefront endpoint sits under the discovery document's `storefront_url` (on Cresva, `https://cresva.ai/api/storefront/<brandId>`); `/health` and `/trust/compare` take no storefront and sit one level up.
2. **Recommendations.** 3.0: `GET /recommend/{id}`. 3.1: `GET /recommend?product_id={id}`.
3. **Compare.** 3.0: `POST /compare` with `product_ids`, 2 to 10. 3.1: `GET /compare?ids=`, 2 to 5 distinct ids.
4. **Bundles.** 3.0: `GET /bundles/{id}`. 3.1: no single-bundle route; `GET /bundles` and `GET /bundles/for-product/{productId}`.
5. **Disputes.** 3.0: `POST /transactions/{id}/dispute`. 3.1: removed; the only dispute route is `POST /transactions/{id}/confirmation-window/dispute`. Dispute states are `open_dispute`, `investigating_dispute`, `resolved_buyer`, `resolved_seller` and `closed_dispute`.
6. **Feedback summary.** 3.0: `GET /feedback/summary` with entity parameters. 3.1: `GET /feedback`, scoped to the storefront, no parameters.
7. **Trust compare.** 3.0: `?entities=`. 3.1: `?brands=`, 2 to 5 storefront ids.
8. **Discovery document.** 3.0: `storefront`, `endpoints`, `trust` and `auth` objects, boolean `capabilities`. 3.1: flat `type`, `is_storefront`, `storefront_url`, `brand_id`, `brand_name`, `capabilities` as an array of names, `supported_currencies`, `supported_languages`, `rate_limits` and `documentation`; a host with no storefront named returns a `type: "platform"` document instead.
9. **Trust score and tiers.** 3.0: 0.0 to 1.0, tiers `new`, `verified`, `trusted`, `premium`. 3.1: 0 to 100, tiers `platinum` (90 and above), `gold` (75), `silver` (60), `bronze` (40), otherwise `unrated`.
10. **Trust formula.** 3.0: a required five-input formula. 3.1: seven weighted components; unmeasured components are left out and the rest re-weighted; no tier is published when less than half the weight is measured.
11. **Feedback body.** 3.0: `rating` 1 to 5 with `categories`. 3.1: `ratings` with `product_accuracy`, `fulfillment_speed`, `packaging_quality` and `overall_satisfaction`, plus `agent_platform`, `issues` and `comment`; a secret key is required.
12. **Negotiation states.** 3.0: `pending`, `proposed`, `counter`, `accepted`, `rejected`, `expired`. 3.1: a negotiation is active until it is accepted, rejected, withdrawn or expires, and each reply's `status` is one of `counter_offer`, `accepted`, `rejected`, `withdrawn`, `expired` or `inquiry_response`.
13. **Negotiation request.** 3.0: no `action` on initiate, single-product offer. 3.1: `action` is required (`initiate`, `counter`, `accept`, `reject`, `withdraw`, `inquire`), `agent.session_id` is required, and an offer carries a `products` list with `total_proposed`.
14. **Negotiation timeout.** 3.0: 30 minutes by default. 3.1: 60 minutes by default; at most 5 rounds by default.
15. **Price hold.** 3.0: `duration_minutes`, default 30, up to 1440. 3.1: `hold_minutes`, default 15, clamped to 1 to 30; a secret key is required.
16. **Transaction states.** 3.0: `created`, `pending`, `paid`, `completed`, `cancelled`, `failed`, `disputed`, `resolved`. 3.1: `created_txn`, `confirmed_txn`, `paid_txn`, `fulfilling_txn`, `completed_txn`, `cancelled_txn`, `refunded_txn`, `disputed_txn`, returned exactly as written.
17. **Create transaction.** 3.0: `shipping`, `payment.token` and a required `idempotency_key`. 3.1: the body is `items`, `buyer.session_id` and `currency`; no idempotency key is read anywhere. Cresva's storefront answers this route with `410 Gone`, and orders go through checkout sessions instead.
18. **Dispute body.** 3.0: `category`, `evidence`, `requested_resolution`, `requested_by`. 3.1: `reason` only.
19. **Authentication.** 3.0: every product endpoint requires a Bearer key and answers 401 without one. 3.1: a Bearer key for that storefront is accepted; without one, requests are served under a per-address anonymous limit; an unknown key is 401 and another storefront's key 403; writes that commit the merchant need a secret key.
20. **Capability gating.** 3.0: capabilities unlocked by trust tier. 3.1: nothing is gated by trust tier; negotiation, offer claims, bundles and checkout are gated by whether the merchant has enabled them.
21. **Every endpoint in the tables** checked against its route: query, products, reviews, pricing and offers bodies and responses now carry the field names the implementation reads and returns.

Also in 3.1: monetary amounts are JSON numbers rather than two-decimal strings; the error envelope is described as it is served; the storefront root (`GET {storefront_url}`), checkout sessions and the trust network endpoints are documented.

## Reference Implementations

- Working examples are available in the [`/examples`](../examples) directory
- Full API documentation is available at [developers.cresva.ai](https://developers.cresva.ai)
