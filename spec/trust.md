# ACP Trust Specification

**ACP Version**: 2.0
**Status**: Candidate Recommendation

## Overview

The trust specification defines how reputation is computed, shared, and used across the ACP network. Trust is federated: no single platform controls trust scores. Scores are derived from transaction history, response quality, and verification status across all participating platforms.

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/trust` | Get trust score for the current entity |
| `GET` | `/trust/compare` | Compare trust scores between entities |
| `POST` | `/feedback` | Submit transaction feedback |
| `GET` | `/feedback/summary` | Get feedback summary for an entity |

## Trust Score Model

### Score Computation

Trust scores are a weighted composite of multiple signals:

| Signal | Weight | Description |
|--------|--------|-------------|
| `transaction_history` | 35% | Volume and recency of completed transactions |
| `completion_rate` | 25% | Ratio of completed to cancelled/disputed transactions |
| `response_quality` | 20% | Average feedback ratings from counterparties |
| `verification_status` | 10% | Platform verification checks passed |
| `dispute_rate` | 10% | Inverse of dispute frequency (lower is better) |

The final score is a value between 0.0 and 1.0, computed as:

```
trust_score = (transaction_history * 0.35)
            + (completion_rate * 0.25)
            + (response_quality * 0.20)
            + (verification_status * 0.10)
            + ((1 - dispute_rate) * 0.10)
```

Each component is normalized to a 0.0-1.0 range before weighting.

### Trust Tiers

| Tier | Score Range | Description |
|------|-------------|-------------|
| `new` | 0.00 - 0.29 | New entity, limited history |
| `verified` | 0.30 - 0.59 | Identity verified, some transaction history |
| `trusted` | 0.60 - 0.84 | Established track record, low dispute rate |
| `premium` | 0.85 - 1.00 | Exceptional history, highest level of trust |

### Tier Capabilities

| Capability | new | verified | trusted | premium |
|-----------|-----|----------|---------|---------|
| Product browsing | Yes | Yes | Yes | Yes |
| Purchasing | Limited | Yes | Yes | Yes |
| Negotiation | No | Limited | Yes | Priority |
| Bulk pricing | No | No | Yes | Yes |
| Extended escrow | No | No | Yes | Yes |
| Rate limit multiplier | 1x | 2x | 5x | 10x |

## GET /trust

Get the trust score for the authenticated entity (agent or storefront).

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `entity_type` | string | OPTIONAL | `agent` or `storefront` (inferred from auth if omitted) |
| `entity_id` | string | OPTIONAL | Specific entity ID (defaults to authenticated entity) |

### Response

```json
{
  "entity_id": "agent_abc123",
  "entity_type": "agent",
  "trust": {
    "score": 0.87,
    "tier": "premium",
    "components": {
      "transaction_history": 0.92,
      "completion_rate": 0.95,
      "response_quality": 0.83,
      "verification_status": 1.0,
      "dispute_rate": 0.02
    }
  },
  "stats": {
    "total_transactions": 1247,
    "completed_transactions": 1198,
    "disputed_transactions": 12,
    "avg_transaction_value": "89.50",
    "platforms_active": 8,
    "member_since": "2025-06-15T00:00:00Z"
  },
  "verification": {
    "identity_verified": true,
    "email_verified": true,
    "platform_verified": true,
    "verified_at": "2025-07-01T10:00:00Z"
  },
  "updated_at": "2026-03-29T12:00:00Z"
}
```

### Example

```bash
curl "https://example.com/api/storefront/trust" \
  -H "Authorization: Bearer YOUR_API_KEY"
```

## GET /trust/compare

Compare trust scores between two or more entities.

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `entities` | string | REQUIRED | Comma-separated list of entity IDs |

### Response

```json
{
  "comparisons": [
    {
      "entity_id": "storefront_001",
      "entity_type": "storefront",
      "trust_score": 0.87,
      "tier": "premium",
      "transaction_count": 12450
    },
    {
      "entity_id": "storefront_002",
      "entity_type": "storefront",
      "trust_score": 0.64,
      "tier": "trusted",
      "transaction_count": 3210
    }
  ]
}
```

### Example

```bash
curl "https://example.com/api/storefront/trust/compare?entities=storefront_001,storefront_002" \
  -H "Authorization: Bearer YOUR_API_KEY"
```

## POST /feedback

Submit feedback for a completed transaction. Feedback contributes to the trust score computation.

### Request Body

```json
{
  "transaction_id": "string (REQUIRED)",
  "entity_id": "string (REQUIRED)",
  "entity_type": "string (REQUIRED: agent|storefront)",
  "rating": "integer (REQUIRED, 1-5)",
  "categories": {
    "product_accuracy": "integer (OPTIONAL, 1-5)",
    "communication": "integer (OPTIONAL, 1-5)",
    "shipping_speed": "integer (OPTIONAL, 1-5)",
    "value_for_money": "integer (OPTIONAL, 1-5)"
  },
  "comment": "string (OPTIONAL, max 500 characters)",
  "anonymous": "boolean (OPTIONAL, default: false)"
}
```

### Response

```json
{
  "feedback_id": "fb_abc123",
  "transaction_id": "txn_abc123",
  "status": "submitted",
  "created_at": "2026-04-05T10:00:00Z",
  "trust_impact": {
    "previous_score": 0.86,
    "new_score": 0.87,
    "change": 0.01
  }
}
```

### Example

```bash
curl -X POST "https://example.com/api/storefront/feedback" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "transaction_id": "txn_abc123",
    "entity_id": "storefront_001",
    "entity_type": "storefront",
    "rating": 5,
    "categories": {
      "product_accuracy": 5,
      "communication": 4,
      "shipping_speed": 5,
      "value_for_money": 5
    },
    "comment": "Excellent product quality and fast shipping"
  }'
```

## GET /feedback/summary

Get an aggregated feedback summary for an entity.

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `entity_id` | string | REQUIRED | Entity to get feedback for |
| `entity_type` | string | REQUIRED | `agent` or `storefront` |
| `period` | string | OPTIONAL | Time period: `30d`, `90d`, `365d`, `all` (default: `all`) |

### Response

```json
{
  "entity_id": "storefront_001",
  "entity_type": "storefront",
  "period": "all",
  "summary": {
    "total_feedback": 8934,
    "average_rating": 4.6,
    "rating_distribution": {
      "5": 5670,
      "4": 2010,
      "3": 780,
      "2": 310,
      "1": 164
    },
    "category_averages": {
      "product_accuracy": 4.7,
      "communication": 4.4,
      "shipping_speed": 4.5,
      "value_for_money": 4.6
    }
  },
  "trends": {
    "last_30d_average": 4.7,
    "last_90d_average": 4.6,
    "direction": "improving"
  }
}
```

## Federation

### How Federation Works

Trust in ACP is not centralized. Multiple platforms participate in the trust network, and scores are computed across all of them:

1. **Local signals**: Each platform records transactions, disputes, and feedback for entities that interact through it
2. **Signal sharing**: Platforms periodically share anonymized trust signals with the federation
3. **Score computation**: Each platform computes trust scores using the shared signals plus its own local data
4. **Consistency**: While scores may vary slightly between platforms due to timing, they converge as signals propagate

### Federation Protocol

Platforms that participate in ACP trust federation MUST:

1. Share anonymized transaction completion and dispute rates on a daily basis
2. Accept trust signals from other federated platforms
3. Weight local signals and federated signals according to the standard formula
4. Not artificially inflate or deflate trust scores for competitive advantage

### Trust Portability

An entity's trust score is portable across all ACP-participating platforms. When an agent with a `trusted` tier on Platform A interacts with a storefront on Platform B, Platform B SHOULD honor the federated trust score. Platforms MAY apply a confidence adjustment for entities with limited local history.

## Requirements

1. All ACP platforms MUST compute trust scores using the weighted formula defined in this specification.
2. Trust scores MUST be updated at least once per day.
3. Trust tiers MUST use the score ranges defined in this specification.
4. Platforms MUST NOT expose raw trust signals that could identify individual transaction participants.
5. Feedback MUST be linked to a completed transaction. Storefronts MUST reject feedback for transactions that are not in `completed` or `resolved` state.
6. Feedback ratings MUST use a 1-5 integer scale.
7. Feedback MUST NOT be editable after submission. A new feedback entry MAY be submitted for the same transaction to supersede the previous one.
8. Anonymous feedback MUST NOT reveal the submitter's identity to the rated entity.
9. Platforms MUST implement anti-gaming measures to prevent artificial trust inflation (e.g., circular transactions, fake feedback).
10. Trust score computation MUST be deterministic given the same input signals.
11. Platforms that participate in federation MUST share signals at least once every 24 hours.
12. Trust data MUST be retained for at least 2 years for audit purposes.
