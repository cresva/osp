# Open Storefront Protocol (OSP)

An open protocol for structured commerce between AI agents and storefronts.

## Why the name changed

**This protocol was called the Agent Commerce Protocol (ACP) until September 2026. It is now the Open Storefront Protocol (OSP).**

The old name collided with somebody else's. The **Agentic Commerce Protocol**, also abbreviated ACP, is maintained by OpenAI and Stripe, published under Apache 2.0 at [agenticcommerce.dev](https://www.agenticcommerce.dev/), and is the better known of the two. Two different specifications sharing one acronym is a problem for the reader rather than for us: a merchant told to "implement ACP" could not tell which document was meant, and neither could a search engine.

The new name also says what this is for. OSP is not a distribution channel. It is the interface a storefront publishes so that an agent reads the merchant's own terms, the floors, caps, offers and approvals, rather than inferring them from a product page.

**Nothing about the old name stops working.** Storefronts should keep serving `/.well-known/acp.json` alongside `/.well-known/osp.json`, and keep emitting `acp_version` alongside `osp_version`. The GitHub repository moved from `cresva/acp` to `cresva/osp`, and GitHub redirects the old URL for both web and git remotes. See [`spec/discovery.md`](./spec/discovery.md) for what a storefront must serve.

[![OSP Version](https://img.shields.io/badge/OSP-v3.1-blue.svg)](https://github.com/cresva/osp/tree/main/spec)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://github.com/cresva/osp/blob/main/LICENSE)
[![Spec Status](https://img.shields.io/badge/Spec-Published_draft-orange.svg)](https://github.com/cresva/osp/tree/main/spec)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/cresva/osp/blob/main/CONTRIBUTING.md)

## Status

OSP v3.1 is a **published draft, written and maintained by Cresva, Inc.** It is
not on a standards track at any standards body, and terms from the W3C process
such as "Candidate Recommendation" do not apply to it.

The specification is complete and Cresva's reference endpoints are
implemented. **No merchant storefront is live on the protocol yet**: the only
orders placed through it are Cresva's own test orders on its development
store. The specification is written from Cresva's deployed implementation, so
the two describe the same endpoints, fields and limits; the
[changelog](./spec/README.md#changelog) lists what changed in 3.1. Where
this document uses the present tense about trust federation or agent
behaviour, it is describing what the specification defines rather than
something currently running.

## What is OSP?

AI agents are becoming the primary interface for consumer commerce. Systems like ChatGPT, Claude, and Gemini increasingly handle product discovery, comparison, and purchasing on behalf of users. But there is no standard protocol for how these agents interact with brands and retailers. Each integration is bespoke, fragile, and opaque.

OSP defines a structured, machine-readable interface for agent-to-storefront commerce. It covers the full transaction lifecycle: discovery, product search, price negotiation, transaction execution, and post-purchase feedback. Any AI platform can integrate with any OSP-compliant storefront without custom code.

The protocol is designed for trust at scale. It specifies a federated trust system for tracking reputation across platforms, and structured negotiation for dynamic pricing without back-channel deals. **Cresva never holds, receives, routes, or moves funds.** OSP facilitates discovery, negotiation, and order handoff; the buyer pays the storefront directly, on the storefront's own payment rails.

## Quick Example

Discover a storefront and search for products:

```bash
# 1. Discover the storefront. The answer's storefront_url is the base for
#    every endpoint below (on Cresva: https://cresva.ai/api/storefront/<brand id>).
curl https://example.com/.well-known/osp.json
BASE="<storefront_url from the discovery document>"

# 2. Search for products (a key is optional; without one the anonymous limit applies)
curl "$BASE/search?q=sustainable+sneakers&limit=5" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Accept: application/json"

# 3. Structured query
curl -X POST "$BASE/query" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "agent": { "platform": "example-agent", "session_id": "sess_8f2a" },
    "query": {
      "text": "white sneakers, sustainable materials",
      "intent": "search",
      "filters": { "price_max": 150, "in_stock": true }
    }
  }'
```

## How It Works

```
Agent                                    Storefront
  |                                          |
  |  1. GET /.well-known/osp.json            |
  |  --------- DISCOVER ------------------>  |
  |  <-------- capabilities, endpoints ----  |
  |                                          |
  |  2. POST /query                          |
  |  --------- QUERY ----------------------> |
  |  <-------- matching products -----------  |
  |                                          |
  |  3. POST /negotiate                      |
  |  --------- NEGOTIATE ------------------> |
  |  <-------- offer, counter, accept ------  |
  |                                          |
  |  4. POST /checkout/sessions (+ complete) |
  |  --------- CHECKOUT ------------------->  |
  |  <-------- unpaid order, payment link --  |
  |                                          |
```

1. **Discovery** - The agent resolves `/.well-known/osp.json` to learn what the storefront supports
2. **Query** - The agent searches or queries products using structured intent
3. **Negotiate** - The agent and storefront negotiate pricing, bundles, or terms
4. **Checkout** - A checkout session priced from the catalogue becomes an unpaid order with the merchant; the buyer pays the storefront directly, on the storefront's own payment rails

## Core Concepts

**Storefronts** are brands or retailers that expose their product catalog and transaction capabilities through OSP-compliant endpoints. A storefront publishes a discovery document and implements the protocol endpoints it supports.

**Agents** are AI systems that act on behalf of consumers. They discover storefronts, search for products, negotiate terms, and execute transactions. Any AI platform can implement an OSP agent client.

**Trust Scores** are federated reputation metrics, specified to be computed across participating platforms. Scores range from 0 to 100 and are published with a tier; nothing in the protocol is gated by trust tier. The design puts trust under no single platform's control; today Cresva is the only implementer, so that property is a goal of the design rather than a description of a running federation.

**Negotiation** is a structured protocol for dynamic pricing between agents and storefronts. It supports proposals, counteroffers, acceptance, and rejection with defined state transitions and time-to-live constraints.

**Payments** are never Cresva's to hold. OSP does not define an escrow or settlement flow, and Cresva never holds, receives, routes, finances, insures, or pays out funds. The buyer pays the storefront directly, through the storefront's own payment processor, on the storefront's own rails. Anyone processing payment is responsible for the money-transmission licensing it requires in their own jurisdiction; OSP requires none of Cresva, because Cresva is not a party to the payment.

## Protocol Specification

The full protocol specification is maintained in the [`/spec`](./spec) directory. The current version is **OSP v3.1**, a published draft.

- [Discovery](./spec/discovery.md) - Storefront discovery via `/.well-known/osp.json`
- [Products](./spec/products.md) - Product listing, search, and structured queries
- [Negotiation](./spec/negotiation.md) - Price negotiation, offers, and bundles
- [Transactions](./spec/transactions.md) - Transaction lifecycle and dispute resolution
- [Trust](./spec/trust.md) - Federated trust scoring and feedback

## Getting Started

### For Brands (Storefronts)

1. **Create a storefront** on [Cresva](https://cresva.ai) and configure your product catalog
2. **Publish your discovery document** at `/.well-known/osp.json` with your supported endpoints and capabilities
3. **Start receiving agent queries** - AI platforms will discover and interact with your storefront automatically

### For AI Platforms (Agents)

1. **Discover storefronts** by resolving `/.well-known/osp.json` at any OSP-compliant domain
2. **Query products** using the search and structured query endpoints returned in the discovery document
3. **Complete purchases** through negotiation and checkout sessions; the buyer pays the storefront directly, on the storefront's own payment rails

### For Developers

Full API documentation, SDKs, and integration guides are available at [developers.cresva.ai](https://developers.cresva.ai).

## API Reference

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/.well-known/osp.json` | Discover storefront capabilities and endpoints |
| `GET` | `/products` | List products with pagination and filtering |
| `GET` | `/products/{id}` | Get a single product by ID |
| `GET` | `/search` | Full-text search with filters |
| `POST` | `/query` | Structured agent query with intent |
| `GET` | `/recommend?product_id={id}` | Get product recommendations |
| `GET` | `/compare?ids={id},{id}` | Compare two to five products |
| `GET` | `/reviews/{id}` | Get product reviews |
| `POST` | `/pricing` | Get dynamic pricing for a product |
| `POST` | `/pricing/hold` | Hold a price for a limited time |
| `POST` | `/negotiate` | Initiate or continue a negotiation |
| `GET` | `/offers` | List available offers |
| `GET` | `/offers/{id}` | Get a specific offer |
| `POST` | `/offers/{id}/claim` | Claim an offer |
| `GET` | `/bundles` | List available bundles |
| `GET` | `/bundles/for-product/{productId}` | List bundles that include a product |
| `POST` | `/checkout/sessions` | Open a checkout session priced from the catalogue |
| `POST` | `/checkout/sessions/{id}/complete` | Complete a session as an unpaid order with the merchant |
| `GET` | `/checkout/sessions/{id}/status` | Read a session and whether it has been paid |
| `POST` | `/transactions` | Create a transaction (answers `410 Gone` on Cresva; use checkout sessions) |
| `GET` | `/transactions/{id}` | Get transaction status |
| `POST` | `/transactions/{id}/confirm` | Confirm a transaction |
| `POST` | `/transactions/{id}/cancel` | Cancel a transaction |
| `POST` | `/transactions/{id}/confirmation-window/confirm` | Close a confirmation window early |
| `POST` | `/transactions/{id}/confirmation-window/dispute` | Dispute a transaction inside its confirmation window |
| `GET` | `/` | Storefront root: an index of its endpoints |
| `GET` | `/trust` | Get the storefront's trust score |
| `GET` | `/trust/compare?brands={id},{id}` | Compare trust scores (see below) |
| `POST` | `/feedback` | Submit transaction feedback (secret key) |
| `GET` | `/feedback` | Get the storefront's feedback summary |
| `GET` | `/health` | Health check |

All endpoints are relative to the `storefront_url` in the discovery document, except `/health` and `/trust/compare`, which take no brand and sit at `https://cresva.ai/api/storefront/health` and `https://cresva.ai/api/storefront/trust/compare`. See the [full specification](./spec) for request/response schemas and for which endpoints need a key.

## Trust System

OSP specifies a federated trust model in which trust scores are computed across participating platforms rather than controlled by any single entity.

This is design intent. No platform other than Cresva implements OSP trust scoring today, and with no recorded transactions there is no cross-platform history to aggregate, so the federation described below does not yet exist.

- **Score range**: 0 to 100
- **Tiers** (Cresva's implementation): `platinum` (90 and above), `gold` (75 and above), `silver` (60 and above), `bronze` (40 and above); below 40 a storefront is `unrated`
- **Inputs**: seven weighted components (data accuracy, fulfillment speed, return rate, negotiation fairness, response reliability, dispute record, customer satisfaction); unmeasured components are left out and the rest re-weighted
- **Federation**: scores are specified to aggregate data from OSP-participating platforms via a shared trust ledger

Trust is published for agents to weigh; nothing in the protocol is gated by trust tier. See the [Trust specification](./spec/trust.md) for details.

## SDKs

| Language | Package | Install |
|----------|---------|---------|
| JavaScript/TypeScript | [`@cresva/osp`](https://www.npmjs.com/package/@cresva/osp) on npm | `npm install @cresva/osp` |

Its source is in this repository, in [`packages/osp`](./packages/osp), published from GitHub Actions with npm provenance. `@cresva/osp` succeeds `@cresva/acp`, which stays on npm and is deprecated in place.

## Community

- **Developer Portal**: [developers.cresva.ai](https://developers.cresva.ai)
- **Protocol Spec**: [`/spec`](./spec) in this repository
- **Issues**: [GitHub Issues](https://github.com/cresva/osp/issues) for bugs and protocol feedback
- **Discussions**: [GitHub Discussions](https://github.com/cresva/osp/discussions) for questions and proposals
- **X**: [@cresvaai](https://x.com/cresvaai)

## Contributing

OSP is published under an open licence, which means anyone may implement, fork or extend it without permission. It is not community-governed: every commit to date is Cresva's and there are no outside contributors yet. Contributions are genuinely welcome, from typo fixes to new protocol proposals. See [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines on reporting issues, proposing changes, and submitting pull requests.

## License

OSP is released under the [MIT License](./LICENSE).

---

OSP is written and maintained by [Cresva, Inc.](https://cresva.ai)
