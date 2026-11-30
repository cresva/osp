# OSP Negotiation Specification

**OSP Version**: 3.1
**Status**: Published draft

## Overview

The negotiation specification covers how an agent learns what it would pay (pricing quotes and price holds), bargains over a basket (negotiation), and uses the merchant's own promotions (offers and bundles). All paths are relative to the discovery document's `storefront_url`. Authentication and rate limits are defined in [Discovery](./discovery.md#authentication-and-rate-limits).

Negotiation is a capability the storefront lists in its discovery document (`negotiate`) only while the merchant has it switched on. An agreed price is recorded against the negotiation; it is not an order, and Cresva never takes payment.

## Endpoints

| Method | Path | Key | Description |
|--------|------|-----|-------------|
| `POST` | `/pricing` | any key | Quote prices for 1 to 20 products |
| `POST` | `/pricing/hold` | secret key | Quote and hold prices for 1 to 30 minutes |
| `GET` | `/pricing/hold?hold_id={id}` | secret key | Read a price hold |
| `POST` | `/negotiate` | none | Initiate, continue or end a negotiation, or ask about flexibility |
| `GET` | `/offers` | none | List live offers |
| `GET` | `/offers/{id}` | none | Get one offer |
| `POST` | `/offers/{id}/claim` | none | Claim an offer |
| `GET` | `/bundles` | none | List active bundles |
| `GET` | `/bundles/for-product/{productId}` | none | List bundles that include a product |

There is no single-bundle route.

## Negotiation State Machine

A negotiation is created by an `initiate` request and is identified by its `negotiation_id` (for example `neg_3f9a1c2b7d4e`). It is **active** until it is accepted, rejected, withdrawn, or expires.

```
               initiate
                  |
     +------------+-------------+-----------------+
     |            |             |                 |
  offer at or   offer well    otherwise        negotiation
  above the     below the       |              switched off
  auto-accept   floor           v                 |
  level         |          +---------+            v
     |          |   counter|         |       rejected
     v          v   +----->| ACTIVE  |-----+  (negotiation_disabled)
  ACCEPTED   REJECTED   |  |         |     |
                        |  +----+----+     |
                        |       |          |
                        +-------+          +--> accept   -> ACCEPTED
                     counter (agent),           reject   -> REJECTED
                     storefront counters        withdraw -> WITHDRAWN
                     back                       round limit passed -> REJECTED
                                                TTL passed -> EXPIRED
```

### Reply Status

Every reply carries a `status`:

| Status | Meaning |
|--------|---------|
| `counter_offer` | The storefront counters; the negotiation stays active. The `offer` object holds the counter. |
| `accepted` | The price is agreed and recorded. The `acceptance` object holds the terms. |
| `rejected` | The storefront refuses. The `rejection` object holds the reason. |
| `withdrawn` | The agent withdrew. |
| `expired` | The negotiation was not found, has passed its TTL, or can no longer be continued. |
| `inquiry_response` | Reply to an `inquire` request. No negotiation is created. |

### Rejection Reasons

| `rejection.reason` | When |
|--------------------|------|
| `negotiation_disabled` | The merchant does not negotiate. `rejection.final_offer` repeats the list prices sent. |
| `below_margin` | The opening offer is below 80% of the storefront's floor. |
| `max_rounds_exceeded` | A counter would pass the round limit. |
| `policy` | The request cannot be acted on (for example, no products, or no `negotiation_id`), or negotiation is in a merchant blackout period. |
| `expired` | Used with `status: "expired"`. |

### Transitions

| From | Request | To |
|------|---------|----|
| (none) | `initiate`, offer at or above the auto-accept level and the floor | `accepted` |
| (none) | `initiate`, offer below 80% of the floor | `rejected` (`below_margin`) |
| (none) | `initiate`, otherwise | active, reply `counter_offer` |
| active | `counter` within the round limit | active, reply `counter_offer` |
| active | `counter` past the round limit | `rejected` (`max_rounds_exceeded`) |
| active | `accept` | `accepted` at the storefront's current offer |
| active | `reject` | `rejected` |
| active | `withdraw` | `withdrawn` |
| active | TTL passes | `expired` |

## POST /negotiate

### Request Body

```json
{
  "action": "initiate | counter | accept | reject | withdraw | inquire (REQUIRED)",
  "agent": {
    "platform": "string (OPTIONAL, default \"unknown\")",
    "session_id": "string (REQUIRED)"
  },
  "negotiation_id": "string (REQUIRED for counter, accept, reject, withdraw)",
  "offer": {
    "products": [
      {
        "product_id": "string (REQUIRED)",
        "quantity": "number > 0 (REQUIRED)",
        "original_unit_price": "number > 0 (REQUIRED)",
        "proposed_unit_price": "number > 0 (OPTIONAL)"
      }
    ],
    "total_proposed": "number > 0 (REQUIRED)",
    "currency": "string (REQUIRED)",
    "message": "string (OPTIONAL, up to 500 characters)",
    "conditions": [ { "type": "string", "description": "string" } ]
  },
  "inquiry": {
    "product_id": "string (REQUIRED)",
    "question": "string (REQUIRED)",
    "context": {}
  },
  "protocol_version": "string (OPTIONAL, default \"1.0\")",
  "request_id": "string (OPTIONAL, generated when absent)",
  "timestamp": "string (OPTIONAL, ISO 8601)"
}
```

`offer` is REQUIRED for `initiate` and `counter`, with 1 to 20 products. `inquiry` is REQUIRED for `inquire`. The storefront measures the offer against the catalogue's own price for each product where the catalogue holds one, falling back to `original_unit_price` for a product it does not price.

### Response

```json
{
  "protocol_version": "1.0",
  "request_id": "string",
  "negotiation_id": "string",
  "status": "string (see Reply Status)",
  "state": {
    "round": "integer",
    "max_rounds": "integer",
    "started_at": "string (ISO 8601)",
    "expires_at": "string (ISO 8601)"
  },
  "offer": {
    "products": [
      {
        "product_id": "string",
        "title": "string",
        "quantity": "number",
        "unit_price": "number",
        "original_price": "number",
        "discount_percent": "number",
        "line_total": "number"
      }
    ],
    "subtotal": "number",
    "total": "number",
    "currency": "string",
    "savings": "number",
    "savings_percent": "number",
    "message": "string",
    "valid_until": "string (ISO 8601)",
    "alternatives": [ { "description": "string", "total": "number", "conditions": [] } ]
  },
  "acceptance": {
    "order_reference": null,
    "hold_expires_at": "string (ISO 8601)",
    "terms": "string",
    "recorded": true,
    "ordered": false,
    "next_step": "string"
  },
  "rejection": {
    "reason": "string",
    "message": "string",
    "final_offer": [ { "product_id": "string", "unit_price": "number", "quantity": "number", "line_total": "number" } ]
  },
  "inquiry_response": {
    "flexibility": "moderate | none",
    "details": "string",
    "suggested_offers": []
  },
  "history": [
    { "round": "integer", "actor": "buyer | seller", "action": "string", "offer_total": "number", "timestamp": "string" }
  ],
  "meta": { "brand": "string", "authority_score": "number or null", "response_time_ms": "integer" }
}
```

Only the object matching `status` is present (`offer` for `counter_offer`, `acceptance` for `accepted`, `rejection` for `rejected` and `expired`, `inquiry_response` for `inquiry_response`).

An acceptance is a recorded price, not an order: `ordered` is always `false`, `order_reference` is `null`, and `next_step` tells the agent to take the agreed price to the merchant's own checkout. `hold_expires_at` is 30 minutes after the acceptance. On the storefront's last round, the counter's `message` says it is the best and final offer.

A request with a missing or unknown `action`, or without `agent.session_id`, returns `400` with `{"error": "..."}`. A request that fails validation otherwise returns `400` with `{"error": {"code": "invalid_request", "message": "...", "validation_errors": ["..."]}}`. When the merchant has not enabled negotiation on its plan, the response is `403` with `{"error": "This store is not accepting price negotiation."}`. Replies are not cached.

### Example

```bash
# Initiate
curl -X POST "https://cresva.ai/api/storefront/acme/negotiate" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "initiate",
    "agent": { "platform": "example-agent", "session_id": "sess_8f2a" },
    "offer": {
      "products": [
        { "product_id": "cm3k9x2ab0001", "quantity": 2, "original_unit_price": 129 }
      ],
      "total_proposed": 220,
      "currency": "USD",
      "message": "Two pairs for a running club"
    }
  }'
```

```json
{
  "protocol_version": "1.0",
  "request_id": "6d1f0c8e-2b7a-4c55-9e0a-1f3b8d2c4a77",
  "negotiation_id": "neg_3f9a1c2b7d4e",
  "status": "counter_offer",
  "state": {
    "round": 1,
    "max_rounds": 5,
    "started_at": "2026-12-01T10:00:00.000Z",
    "expires_at": "2026-12-01T11:00:00.000Z"
  },
  "offer": {
    "products": [
      {
        "product_id": "cm3k9x2ab0001",
        "title": "cm3k9x2ab0001",
        "quantity": 2,
        "unit_price": 121,
        "original_price": 129,
        "discount_percent": 6.2,
        "line_total": 242
      }
    ],
    "subtotal": 242,
    "total": 242,
    "currency": "USD",
    "savings": 16,
    "savings_percent": 6.2,
    "message": "How about $242.00?",
    "valid_until": "2026-12-01T10:30:00.000Z",
    "alternatives": []
  },
  "history": [
    { "round": 1, "actor": "buyer", "action": "initiate", "offer_total": 220, "timestamp": "2026-12-01T10:00:00.000Z" },
    { "round": 1, "actor": "seller", "action": "counter", "offer_total": 242, "timestamp": "2026-12-01T10:00:00.000Z" }
  ],
  "meta": { "brand": "Acme Outdoor", "authority_score": 78.5, "response_time_ms": 112 }
}
```

```bash
# Accept the counter
curl -X POST "https://cresva.ai/api/storefront/acme/negotiate" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "accept",
    "agent": { "platform": "example-agent", "session_id": "sess_8f2a" },
    "negotiation_id": "neg_3f9a1c2b7d4e"
  }'
```

## POST /pricing

Quote prices for a basket. Requires a key (public or secret); without one the response is `401`.

### Request Body

```json
{
  "products": [
    { "id": "string (REQUIRED)", "quantity": "integer (OPTIONAL, default 1)" }
  ],
  "context": {
    "loyalty_tier": "string (OPTIONAL)",
    "budget": "number (OPTIONAL)",
    "preferred_currency": "string (OPTIONAL, echoed back; no conversion is done)"
  }
}
```

`products` MUST hold 1 to 20 entries, each with an `id`.

### Response

```json
{
  "pricing": [
    {
      "product_id": "string",
      "unit_price": "number",
      "currency": "string",
      "currency_source": "string",
      "price_source": "string",
      "quantity": "integer",
      "line_total": "number",
      "original_unit_price": "number",
      "savings": "number",
      "savings_percent": "number",
      "price_type": "standard | volume | loyalty | bundle | ...",
      "conditions": [],
      "valid_until": "string or null"
    }
  ],
  "currency": "string or null",
  "subtotal": "number or null",
  "total_savings": "number or null",
  "unavailable": ["string"],
  "requested_currency": "string or null",
  "currency_conversion": "not_supported",
  "bundle_opportunities": [
    { "name": "string", "products": ["string"], "additional_savings_percent": "number", "message": "string" }
  ],
  "valid_until": "string or null"
}
```

Prices come from the catalogue under the merchant's pricing rules, never from the request. `currency`, `subtotal` and `total_savings` are `null` when the lines are in more than one currency. `unavailable` lists requested ids with no priced catalogue entry. When none of the ids is priced the response is `404`. When a product has no currency recorded anywhere the response is `409` with code `no_quote_currency`.

## POST /pricing/hold

Quote prices and hold them. Requires a secret key; otherwise `403`.

### Request Body

```json
{
  "products": [ { "id": "string (REQUIRED)", "quantity": "integer (OPTIONAL, default 1)" } ],
  "hold_minutes": "integer (OPTIONAL, default 15; clamped to 1 to 30)",
  "context": { "loyalty_tier": "string (OPTIONAL)", "budget": "number (OPTIONAL)" }
}
```

Every requested product MUST have a priced catalogue entry, or the response is `404` listing the `unavailable` ids.

### Response

```json
{
  "hold_id": "hold_5c2e9a71b3d0",
  "expires_at": "2026-12-01T10:15:00.000Z",
  "hold_minutes": 15,
  "currency": "USD",
  "subtotal": 258,
  "pricing": [
    {
      "product_id": "cm3k9x2ab0001",
      "unit_price": 129,
      "currency": "USD",
      "quantity": 2,
      "line_total": 258,
      "original_unit_price": 129,
      "savings": 0,
      "savings_percent": 0,
      "price_type": "standard"
    }
  ]
}
```

A hold that cannot be stored returns `503`, and no price is held.

## GET /pricing/hold

Read a hold by `hold_id`. Requires a secret key, and only the key that created the hold may read it (another key gets `403`).

```json
{
  "hold_id": "hold_5c2e9a71b3d0",
  "status": "active",
  "expires_at": "2026-12-01T10:15:00.000Z",
  "currency": "USD",
  "subtotal": 258,
  "pricing": [ "..." ]
}
```

An expired hold returns `404` with `"status": "expired"` and `expired_at`; an unknown hold returns `404` with `"status": "not_found"`.

## GET /offers

List the storefront's live offers.

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `product_id` | string | OPTIONAL | Only offers covering this product |
| `platform` | string | OPTIONAL | Agent platform, for offers targeted at one (detected from the User-Agent when absent) |
| `loyalty_tier` | string | OPTIONAL | Loyalty tier, for offers targeted at one |
| `quantity` | integer | OPTIONAL | Quantity (default 1) |
| `session_id` | string | OPTIONAL | Agent session |
| `base_price` | number | OPTIONAL | When given, each offer's `offerPrice`, `originalPrice` and `savingsPercent` are computed from it |

### Response

```json
{
  "offers": [
    {
      "id": "string",
      "name": "string",
      "discountType": "percent_off | fixed_off | price_override | buy_x_get_y",
      "discountValue": "number",
      "buyQuantity": "integer or null",
      "getQuantity": "integer or null",
      "getFreePercent": "number or null",
      "offerPrice": "number",
      "originalPrice": "number",
      "savingsPercent": "number",
      "expiresAt": "string (ISO 8601)",
      "remaining": "integer or null",
      "priority": "integer"
    }
  ],
  "count": 1,
  "filters": { "product_id": "string or null", "platform": "string or null" }
}
```

Only offers inside their schedule, covering the product, targeted at the caller and not depleted are listed, highest priority first. `offerPrice`, `originalPrice` and `savingsPercent` are `0` unless `base_price` is sent. Offers MAY also carry `headline`, `body` and `cta` copy.

## GET /offers/{id}

```json
{
  "offer": {
    "id": "string",
    "name": "string",
    "description": "string",
    "discountType": "string",
    "discountValue": "number",
    "buyQuantity": "integer or null",
    "getQuantity": "integer or null",
    "getFreePercent": "number or null",
    "scope": {},
    "startAt": "string (ISO 8601)",
    "endAt": "string (ISO 8601)",
    "targeting": {},
    "remaining": "integer or null",
    "priority": "integer"
  }
}
```

An offer that is not active or is outside its schedule returns `404`.

## POST /offers/{id}/claim

Reserve an offer for an agent session.

### Request Body

```json
{
  "session_id": "string (REQUIRED)",
  "quantity": "integer (OPTIONAL, 1 to 100, default 1)",
  "product_id": "string (REQUIRED when the offer covers specific products)",
  "platform": "string (OPTIONAL)",
  "loyalty_tier": "string (OPTIONAL)"
}
```

### Response (`201 Created`)

```json
{
  "claim_id": "string",
  "offer_id": "string",
  "session_id": "sess_8f2a",
  "quantity": 1,
  "expires_at": "2026-12-01T10:15:00.000Z",
  "status": "reserved"
}
```

A claim that cannot be granted (offer inactive or ended, not targeted at this caller, product not covered, inventory exhausted, or the per-agent claim limit reached) returns `409` with the reason. When the merchant has not enabled offers, the response is `403` with code `levers_not_enabled`. A claim id can be turned into an order through a checkout session (see [Transactions](./transactions.md#checkout-sessions)).

## GET /bundles and GET /bundles/for-product/{productId}

Bundles are product groups the merchant prices together.

### Response

```json
{
  "bundles": [
    {
      "id": "string",
      "name": "string",
      "description": "string",
      "products": [],
      "bundlePrice": "number",
      "originalTotal": "number",
      "savingsPercent": "number",
      "source": "string",
      "confidence": "number",
      "validUntil": "string (ISO 8601) or null"
    }
  ],
  "count": 1
}
```

`GET /bundles` returns up to 50 active, in-date bundles and adds `cacheStatus`; `GET /bundles/for-product/{productId}` adds `productId`. Both answer `403` with code `levers_not_enabled` when the merchant has not enabled bundles.

## Requirements

1. A storefront that lists `negotiate` in its discovery document MUST implement `POST /negotiate`, and MUST NOT list it while negotiation is switched off.
2. Every negotiation request MUST carry `action` and `agent.session_id`.
3. Negotiations MUST expire. The default TTL is 60 minutes from initiation.
4. Negotiations MUST have a maximum number of rounds. The default is 5.
5. The storefront MUST NOT agree a price below its floor, computed per line from the catalogue price and the merchant's price rules, and never further below list than the merchant's maximum discount allows.
6. An acceptance MUST state that no order was placed (`ordered: false`).
7. `negotiation_id` MUST be unique and MUST be used for every later action in the same negotiation.
8. Quotes and holds MUST price from the catalogue and the merchant's pricing rules, never from prices in the request.
9. Price holds MUST be honoured until `expires_at` and MUST NOT exceed 30 minutes.
10. Expired, depleted or untargeted offers MUST NOT be claimable; a refused claim returns `409`.
11. Monetary amounts are JSON numbers in the currency named beside them; no currency conversion is performed.
