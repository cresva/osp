# ACP Negotiation Specification

**ACP Version**: 2.0
**Status**: Candidate Recommendation

## Overview

The negotiation specification defines how agents and storefronts negotiate pricing, terms, and offers. Negotiation is an optional capability that storefronts declare in their discovery document. It enables dynamic pricing based on context, trust level, and purchase intent.

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/pricing` | Get dynamic pricing for a product |
| `POST` | `/pricing/hold` | Hold a price for a limited time |
| `POST` | `/negotiate` | Initiate or continue a negotiation |
| `GET` | `/offers` | List available offers |
| `GET` | `/offers/{id}` | Get a specific offer |
| `POST` | `/offers/{id}/claim` | Claim an offer |
| `GET` | `/bundles` | List available bundles |
| `GET` | `/bundles/{id}` | Get a specific bundle |

## Negotiation State Machine

```
                    +-----------+
                    |           |
                    |  PENDING  |
                    |           |
                    +-----+-----+
                          |
                    Agent sends
                    initial offer
                          |
                    +-----v-----+
               +--->|           |---+
               |    | PROPOSED  |   |
               |    |           |   |
               |    +-----+-----+   |
               |          |         |
          Agent|    Storefront      |Storefront
          counters  evaluates       |rejects
               |          |         |
               |    +-----v-----+   |    +-----------+
               |    |           |   +--->|           |
               +----+  COUNTER  |        | REJECTED  |
                    |           |        |           |
                    +-----+-----+        +-----------+
                          |
                    Agent accepts
                    or storefront
                    accepts
                          |
                    +-----v-----+        +-----------+
                    |           |        |           |
                    | ACCEPTED  |        |  EXPIRED  |
                    |           |        |           |
                    +-----------+        +-----------+
```

### States

| State | Description |
|-------|-------------|
| `pending` | Negotiation created but no offer submitted |
| `proposed` | Agent has submitted an offer, awaiting storefront response |
| `counter` | Storefront has countered, awaiting agent response |
| `accepted` | Both parties agree on terms |
| `rejected` | One party has rejected the negotiation |
| `expired` | Negotiation timed out without resolution |

### Transitions

| From | To | Trigger |
|------|----|---------|
| `pending` | `proposed` | Agent submits initial offer |
| `proposed` | `counter` | Storefront counters |
| `proposed` | `accepted` | Storefront accepts |
| `proposed` | `rejected` | Storefront rejects |
| `counter` | `proposed` | Agent counters |
| `counter` | `accepted` | Agent accepts |
| `counter` | `rejected` | Agent rejects |
| Any active state | `expired` | TTL expires without action |

## POST /pricing

Get dynamic pricing for a product based on context and trust level.

### Request Body

```json
{
  "product_id": "string (REQUIRED)",
  "variant_id": "string (OPTIONAL)",
  "quantity": "integer (OPTIONAL, default: 1)",
  "context": {
    "agent_trust_score": "number (OPTIONAL)",
    "intent": "string (OPTIONAL)",
    "session_id": "string (OPTIONAL)"
  }
}
```

### Response

```json
{
  "product_id": "prod_abc123",
  "pricing": {
    "list_price": "129.00",
    "agent_price": "119.00",
    "currency": "USD",
    "discount_percent": 7.75,
    "negotiable": true,
    "floor_price": "109.00"
  },
  "trust_tier_applied": "trusted",
  "valid_until": "2026-03-29T15:00:00Z"
}
```

### Example

```bash
curl -X POST "https://example.com/api/storefront/pricing" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "product_id": "prod_abc123",
    "quantity": 1,
    "context": {
      "agent_trust_score": 0.87,
      "intent": "purchase"
    }
  }'
```

## POST /pricing/hold

Hold a price for a limited time. The held price is guaranteed until the `expires_at` timestamp.

### Request Body

```json
{
  "product_id": "string (REQUIRED)",
  "variant_id": "string (OPTIONAL)",
  "price": "string (REQUIRED)",
  "currency": "string (REQUIRED)",
  "duration_minutes": "integer (OPTIONAL, default: 30, max: 1440)"
}
```

### Response

```json
{
  "hold_id": "hold_abc123",
  "product_id": "prod_abc123",
  "price": "119.00",
  "currency": "USD",
  "created_at": "2026-03-29T14:00:00Z",
  "expires_at": "2026-03-29T14:30:00Z",
  "status": "active"
}
```

## POST /negotiate

Initiate or continue a negotiation session.

### Request Body (Initiate)

```json
{
  "product_id": "string (REQUIRED)",
  "variant_id": "string (OPTIONAL)",
  "quantity": "integer (OPTIONAL, default: 1)",
  "offer": {
    "price": "string (REQUIRED)",
    "currency": "string (REQUIRED)",
    "message": "string (OPTIONAL)"
  },
  "context": {
    "agent_trust_score": "number (OPTIONAL)",
    "intent": "string (OPTIONAL)",
    "justification": "string (OPTIONAL)"
  }
}
```

### Request Body (Continue)

```json
{
  "negotiation_id": "string (REQUIRED)",
  "action": "string (REQUIRED: accept|counter|reject)",
  "offer": {
    "price": "string (REQUIRED if action is counter)",
    "currency": "string (REQUIRED if action is counter)",
    "message": "string (OPTIONAL)"
  }
}
```

### Response

```json
{
  "negotiation_id": "neg_xyz789",
  "status": "counter",
  "product_id": "prod_abc123",
  "history": [
    {
      "round": 1,
      "party": "agent",
      "action": "propose",
      "price": "100.00",
      "currency": "USD",
      "message": "Bulk purchase of 5 units",
      "timestamp": "2026-03-29T14:00:00Z"
    },
    {
      "round": 2,
      "party": "storefront",
      "action": "counter",
      "price": "115.00",
      "currency": "USD",
      "message": "Best price for trusted agents with 5+ unit orders",
      "timestamp": "2026-03-29T14:00:05Z"
    }
  ],
  "current_offer": {
    "price": "115.00",
    "currency": "USD",
    "party": "storefront"
  },
  "expires_at": "2026-03-29T14:30:00Z",
  "max_rounds": 5,
  "rounds_remaining": 3
}
```

### Example

```bash
# Initiate a negotiation
curl -X POST "https://example.com/api/storefront/negotiate" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "product_id": "prod_abc123",
    "quantity": 5,
    "offer": {
      "price": "100.00",
      "currency": "USD",
      "message": "Purchasing 5 units for a corporate client"
    },
    "context": {
      "agent_trust_score": 0.87,
      "intent": "purchase",
      "justification": "Bulk order, repeat customer"
    }
  }'

# Accept a counter-offer
curl -X POST "https://example.com/api/storefront/negotiate" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "negotiation_id": "neg_xyz789",
    "action": "accept"
  }'
```

## GET /offers

List available offers for the authenticated agent.

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `limit` | integer | OPTIONAL | Number of offers (default: 20, max: 100) |
| `offset` | integer | OPTIONAL | Pagination offset |
| `status` | string | OPTIONAL | Filter by status: `active`, `claimed`, `expired` |

### Response

```json
{
  "offers": [
    {
      "id": "offer_001",
      "type": "discount",
      "description": "15% off sustainable collection for trusted agents",
      "discount_percent": 15,
      "applicable_categories": ["sustainable"],
      "min_trust_tier": "trusted",
      "valid_from": "2026-03-01T00:00:00Z",
      "valid_until": "2026-03-31T23:59:59Z",
      "status": "active",
      "max_claims": 100,
      "current_claims": 47
    }
  ],
  "pagination": {
    "total": 3,
    "limit": 20,
    "offset": 0,
    "has_more": false
  }
}
```

## POST /offers/{id}/claim

Claim an offer. Returns the offer with updated status and a claim code for use in transactions.

### Response

```json
{
  "offer_id": "offer_001",
  "claim_id": "claim_abc123",
  "status": "claimed",
  "discount_percent": 15,
  "valid_until": "2026-03-31T23:59:59Z",
  "applicable_to": {
    "categories": ["sustainable"],
    "product_ids": []
  }
}
```

## GET /bundles and GET /bundles/{id}

Bundles are pre-configured product groups with combined pricing.

### Bundle Object

```json
{
  "id": "bundle_001",
  "name": "Sustainable Runner Kit",
  "description": "Complete running set: shoes, socks, and water bottle",
  "products": [
    { "product_id": "prod_abc123", "quantity": 1 },
    { "product_id": "prod_def456", "quantity": 2 },
    { "product_id": "prod_ghi789", "quantity": 1 }
  ],
  "pricing": {
    "individual_total": "189.00",
    "bundle_price": "159.00",
    "currency": "USD",
    "savings_percent": 15.87
  },
  "available": true,
  "valid_until": "2026-04-30T23:59:59Z"
}
```

## Trust-Based Pricing Tiers

Storefronts MAY offer different pricing based on the agent's trust tier:

| Trust Tier | Typical Discount | Negotiation Access |
|------------|-----------------|-------------------|
| `new` | 0% | Not available |
| `verified` | 0-5% | Limited (max 2 rounds) |
| `trusted` | 5-15% | Full (max 5 rounds) |
| `premium` | 10-25% | Priority (max 10 rounds, dedicated queue) |

These tiers are guidelines. Storefronts have full discretion over pricing and negotiation policies.

## Requirements

1. Storefronts that declare `negotiation: true` in their discovery document MUST implement `POST /negotiate`.
2. Negotiations MUST have a maximum TTL. The default SHOULD be 30 minutes.
3. Negotiations MUST have a maximum number of rounds. The default SHOULD be 5.
4. The storefront MUST NOT accept an offer below its configured floor price.
5. Price holds MUST be honored until the `expires_at` timestamp. After expiration, the price hold is void.
6. Price hold duration MUST NOT exceed 1440 minutes (24 hours).
7. Each negotiation round MUST include the full history of previous rounds.
8. The `negotiation_id` MUST be unique and MUST be used for all subsequent actions in the same negotiation.
9. Offers MUST include `valid_from` and `valid_until` timestamps. Expired offers MUST NOT be claimable.
10. Storefronts SHOULD return `409 Conflict` if an agent attempts to claim an offer that has reached its maximum claims.
11. Bundle pricing MUST reflect a discount compared to purchasing items individually.
12. All monetary values MUST be represented as strings with exactly two decimal places.
