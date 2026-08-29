# Agent Commerce Protocol (ACP)

An open protocol for structured commerce between AI agents and storefronts.

[![ACP Version](https://img.shields.io/badge/ACP-v3.0-blue.svg)](https://github.com/cresva/acp/tree/main/spec)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://github.com/cresva/acp/blob/main/LICENSE)
[![Spec Status](https://img.shields.io/badge/Spec-Published_draft-orange.svg)](https://github.com/cresva/acp/tree/main/spec)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/cresva/acp/blob/main/CONTRIBUTING.md)

## Status

ACP v3.0 is a **published draft, written and maintained by Cresva, Inc.** It is
not on a standards track at any standards body, and terms from the W3C process
such as "Candidate Recommendation" do not apply to it.

The specification is complete and the reference endpoints are implemented.
**Nothing has transacted through the protocol yet**: there are no live
storefront deployments, no recorded agent sessions and no transactions. Where
this document uses the present tense about trust federation or agent
behaviour, it is describing what the specification defines rather than
something currently running.

## What is ACP?

AI agents are becoming the primary interface for consumer commerce. Systems like ChatGPT, Claude, and Gemini increasingly handle product discovery, comparison, and purchasing on behalf of users. But there is no standard protocol for how these agents interact with brands and retailers. Each integration is bespoke, fragile, and opaque.

ACP defines a structured, machine-readable interface for agent-to-storefront commerce. It covers the full transaction lifecycle: discovery, product search, price negotiation, transaction execution, and post-purchase feedback. Any AI platform can integrate with any ACP-compliant storefront without custom code.

The protocol is designed for trust at scale. It specifies a federated trust system for tracking reputation across platforms, and structured negotiation for dynamic pricing without back-channel deals. **Cresva never holds, receives, routes, or moves funds.** ACP facilitates discovery, negotiation, and order handoff; the buyer pays the storefront directly, on the storefront's own payment rails. A transaction record may note that a payment happened elsewhere (for example, a payment provider and external reference id), but that is a record, not custody.

## Quick Example

Discover a storefront and search for products:

```bash
# 1. Discover the storefront
curl https://example.com/.well-known/acp.json

# 2. Search for products
curl "https://example.com/api/storefront/search?q=sustainable+sneakers&limit=5" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Accept: application/json"

# 3. Query with agent intent
curl -X POST https://example.com/api/storefront/query \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "intent": "purchase",
    "query": "white sneakers under $150, sustainable materials",
    "budget": { "max": 150, "currency": "USD" },
    "preferences": { "sustainability": true }
  }'
```

## How It Works

```
Agent                                    Storefront
  |                                          |
  |  1. GET /.well-known/acp.json            |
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
  |  4. POST /transactions                   |
  |  --------- TRANSACT ------------------->  |
  |  <-------- payment confirmed, order created --  |
  |                                          |
```

1. **Discovery** - The agent resolves `/.well-known/acp.json` to learn what the storefront supports
2. **Query** - The agent searches or queries products using structured intent
3. **Negotiate** - The agent and storefront negotiate pricing, bundles, or terms
4. **Transact** - The purchase executes; the buyer pays the storefront directly, on the storefront's own payment rails

## Core Concepts

**Storefronts** are brands or retailers that expose their product catalog and transaction capabilities through ACP-compliant endpoints. A storefront publishes a discovery document and implements the protocol endpoints it supports.

**Agents** are AI systems that act on behalf of consumers. They discover storefronts, search for products, negotiate terms, and execute transactions. Any AI platform can implement an ACP agent client.

**Trust Scores** are federated reputation metrics, specified to be computed across participating platforms. Scores range from 0 to 1 and are intended to gate features such as negotiation and priority pricing. The design puts trust under no single platform's control; today Cresva is the only implementer, so that property is a goal of the design rather than a description of a running federation.

**Negotiation** is a structured protocol for dynamic pricing between agents and storefronts. It supports proposals, counteroffers, acceptance, and rejection with defined state transitions and time-to-live constraints.

**Payments** are never Cresva's to hold. ACP does not define an escrow or settlement flow, and Cresva never holds, receives, routes, finances, insures, or pays out funds. The buyer pays the storefront directly, through the storefront's own payment processor, on the storefront's own rails. A transaction record may note that a payment happened elsewhere (for example, a payment provider and external reference id), but that is a record, not custody. Anyone processing payment is responsible for the money-transmission licensing it requires in their own jurisdiction; ACP requires none of Cresva, because Cresva is not a party to the payment.

## Protocol Specification

The full protocol specification is maintained in the [`/spec`](./spec) directory. The current version is **ACP v3.0**, a published draft.

- [Discovery](./spec/discovery.md) - Storefront discovery via `/.well-known/acp.json`
- [Products](./spec/products.md) - Product listing, search, and structured queries
- [Negotiation](./spec/negotiation.md) - Price negotiation, offers, and bundles
- [Transactions](./spec/transactions.md) - Transaction lifecycle and dispute resolution
- [Trust](./spec/trust.md) - Federated trust scoring and feedback

## Getting Started

### For Brands (Storefronts)

1. **Create a storefront** on [Cresva](https://cresva.ai) and configure your product catalog
2. **Publish your discovery document** at `/.well-known/acp.json` with your supported endpoints and capabilities
3. **Start receiving agent queries** - AI platforms will discover and interact with your storefront automatically

### For AI Platforms (Agents)

1. **Discover storefronts** by resolving `/.well-known/acp.json` at any ACP-compliant domain
2. **Query products** using the search and structured query endpoints returned in the discovery document
3. **Complete transactions** through the negotiation and transaction flow; the buyer pays the storefront directly, on the storefront's own payment rails

### For Developers

Full API documentation, SDKs, and integration guides are available at [developers.cresva.ai](https://developers.cresva.ai).

## API Reference

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/.well-known/acp.json` | Discover storefront capabilities and endpoints |
| `GET` | `/products` | List products with pagination and filtering |
| `GET` | `/products/{id}` | Get a single product by ID |
| `GET` | `/search` | Full-text search with filters |
| `POST` | `/query` | Structured agent query with intent |
| `GET` | `/recommend/{id}` | Get product recommendations |
| `POST` | `/compare` | Compare multiple products |
| `GET` | `/reviews/{id}` | Get product reviews |
| `POST` | `/pricing` | Get dynamic pricing for a product |
| `POST` | `/pricing/hold` | Hold a price for a limited time |
| `POST` | `/negotiate` | Initiate or continue a negotiation |
| `GET` | `/offers` | List available offers |
| `GET` | `/offers/{id}` | Get a specific offer |
| `POST` | `/offers/{id}/claim` | Claim an offer |
| `GET` | `/bundles` | List available bundles |
| `GET` | `/bundles/{id}` | Get a specific bundle |
| `POST` | `/transactions` | Create a new transaction |
| `GET` | `/transactions/{id}` | Get transaction status |
| `POST` | `/transactions/{id}/confirm` | Confirm a transaction |
| `POST` | `/transactions/{id}/cancel` | Cancel a transaction |
| `POST` | `/transactions/{id}/dispute` | Dispute a transaction |
| `GET` | `/trust` | Get trust score for current entity |
| `GET` | `/trust/compare` | Compare trust scores |
| `POST` | `/feedback` | Submit transaction feedback |
| `GET` | `/feedback/summary` | Get feedback summary |
| `GET` | `/health` | Health check |

All endpoints are relative to the base URL provided in the discovery document. See the [full specification](./spec) for request/response schemas.

## Trust System

ACP specifies a federated trust model in which trust scores are computed across participating platforms rather than controlled by any single entity.

This is design intent. No platform other than Cresva implements ACP trust scoring today, and with no recorded transactions there is no cross-platform history to aggregate, so the federation described below does not yet exist.

- **Score range**: 0.0 to 1.0
- **Tiers**: `new` (0.0-0.3), `verified` (0.3-0.6), `trusted` (0.6-0.85), `premium` (0.85-1.0)
- **Inputs**: Transaction history, response quality, dispute rate, platform verification status
- **Federation**: scores are specified to aggregate data from ACP-participating platforms via a shared trust ledger

In the design, higher trust unlocks capabilities like negotiation, priority pricing and higher rate limits. See the [Trust specification](./spec/trust.md) for details.

## SDKs

Official SDKs (coming soon):

| Language | Package | Status |
|----------|---------|--------|
| JavaScript/TypeScript | `@cresva/acp-client` | In development |
| Python | `cresva-acp` | In development |
| Go | `github.com/cresva/acp-go` | Planned |

## Community

- **Developer Portal**: [developers.cresva.ai](https://developers.cresva.ai)
- **Protocol Spec**: [`/spec`](./spec) in this repository
- **Issues**: [GitHub Issues](https://github.com/cresva/acp/issues) for bugs and protocol feedback
- **Discussions**: [GitHub Discussions](https://github.com/cresva/acp/discussions) for questions and proposals
- **X**: [@cresvaai](https://x.com/cresvaai)

## Contributing

ACP is published under an open licence, which means anyone may implement, fork or extend it without permission. It is not community-governed: every commit to date is Cresva's and there are no outside contributors yet. Contributions are genuinely welcome, from typo fixes to new protocol proposals. See [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines on reporting issues, proposing changes, and submitting pull requests.

## License

ACP is released under the [MIT License](./LICENSE).

---

ACP is written and maintained by [Cresva, Inc.](https://cresva.ai)
