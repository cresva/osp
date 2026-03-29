# Agent Commerce Protocol (ACP)

An open protocol for structured commerce between AI agents and storefronts.

[![ACP Version](https://img.shields.io/badge/ACP-v2.0-blue.svg)](https://github.com/cresva/acp/tree/main/spec)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://github.com/cresva/acp/blob/main/LICENSE)
[![Spec Status](https://img.shields.io/badge/Spec-Candidate_Recommendation-orange.svg)](https://github.com/cresva/acp/tree/main/spec)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/cresva/acp/blob/main/CONTRIBUTING.md)

## What is ACP?

AI agents are becoming the primary interface for consumer commerce. Systems like ChatGPT, Claude, and Gemini increasingly handle product discovery, comparison, and purchasing on behalf of users. But there is no standard protocol for how these agents interact with brands and retailers. Each integration is bespoke, fragile, and opaque.

ACP defines a structured, machine-readable interface for agent-to-storefront commerce. It covers the full transaction lifecycle: discovery, product search, price negotiation, transaction execution, and post-purchase feedback. Any AI platform can integrate with any ACP-compliant storefront without custom code.

The protocol is designed for trust at scale. A federated trust system tracks reputation across platforms, escrow protects both parties during transactions, and structured negotiation enables dynamic pricing without back-channel deals.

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
  |  <-------- escrow hold, confirmation ---  |
  |                                          |
```

1. **Discovery** - The agent resolves `/.well-known/acp.json` to learn what the storefront supports
2. **Query** - The agent searches or queries products using structured intent
3. **Negotiate** - The agent and storefront negotiate pricing, bundles, or terms
4. **Transact** - The purchase executes with escrow protection for both parties

## Core Concepts

**Storefronts** are brands or retailers that expose their product catalog and transaction capabilities through ACP-compliant endpoints. A storefront publishes a discovery document and implements the protocol endpoints it supports.

**Agents** are AI systems that act on behalf of consumers. They discover storefronts, search for products, negotiate terms, and execute transactions. Any AI platform can implement an ACP agent client.

**Trust Scores** are federated reputation metrics computed across all participating platforms. Scores range from 0 to 1 and determine access to features like negotiation and priority pricing. No single platform controls trust.

**Negotiation** is a structured protocol for dynamic pricing between agents and storefronts. It supports proposals, counteroffers, acceptance, and rejection with defined state transitions and time-to-live constraints.

**Escrow** protects both parties during transactions. Funds are held until the buyer confirms receipt or a dispute resolution process completes. Release and dispute flows are defined in the protocol.

## Protocol Specification

The full protocol specification is maintained in the [`/spec`](./spec) directory. The current version is **ACP v2.0** (Candidate Recommendation).

- [Discovery](./spec/discovery.md) - Storefront discovery via `/.well-known/acp.json`
- [Products](./spec/products.md) - Product listing, search, and structured queries
- [Negotiation](./spec/negotiation.md) - Price negotiation, offers, and bundles
- [Transactions](./spec/transactions.md) - Transaction lifecycle and escrow
- [Trust](./spec/trust.md) - Federated trust scoring and feedback

## Getting Started

### For Brands (Storefronts)

1. **Create a storefront** on [Cresva](https://cresva.ai) and configure your product catalog
2. **Publish your discovery document** at `/.well-known/acp.json` with your supported endpoints and capabilities
3. **Start receiving agent queries** - AI platforms will discover and interact with your storefront automatically

### For AI Platforms (Agents)

1. **Discover storefronts** by resolving `/.well-known/acp.json` at any ACP-compliant domain
2. **Query products** using the search and structured query endpoints returned in the discovery document
3. **Complete transactions** through the negotiation and transaction flow, with built-in escrow protection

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
| `POST` | `/transactions/{id}/escrow/release` | Release escrow funds |
| `POST` | `/transactions/{id}/escrow/dispute` | Dispute a transaction |
| `GET` | `/trust` | Get trust score for current entity |
| `GET` | `/trust/compare` | Compare trust scores |
| `POST` | `/feedback` | Submit transaction feedback |
| `GET` | `/feedback/summary` | Get feedback summary |
| `GET` | `/health` | Health check |

All endpoints are relative to the base URL provided in the discovery document. See the [full specification](./spec) for request/response schemas.

## Trust System

ACP uses a federated trust model. Trust scores are computed across all participating platforms, not controlled by any single entity.

- **Score range**: 0.0 to 1.0
- **Tiers**: `new` (0.0-0.3), `verified` (0.3-0.6), `trusted` (0.6-0.85), `premium` (0.85-1.0)
- **Inputs**: Transaction history, response quality, dispute rate, platform verification status
- **Federation**: Scores aggregate data from all ACP-participating platforms via a shared trust ledger

Higher trust unlocks capabilities like negotiation, priority pricing, and higher rate limits. See the [Trust specification](./spec/trust.md) for details.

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

ACP is an open protocol. Contributions are welcome, from typo fixes to new protocol proposals. See [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines on reporting issues, proposing changes, and submitting pull requests.

## License

ACP is released under the [MIT License](./LICENSE).

---

ACP is maintained by [Cresva, Inc.](https://cresva.ai) and the ACP community.
