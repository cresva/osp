# OSP Trust Specification

**OSP Version**: 3.1
**Status**: Published draft

## Overview

The trust specification defines how a storefront's reputation is scored, published and compared, and how agents leave feedback on completed transactions. Federation, in which scores combine signals from several platforms, is the design intent; today Cresva is the only implementer, so the network figures below describe Cresva's own data.

Per-storefront paths are relative to the discovery document's `storefront_url`. `GET /trust/compare` takes no storefront and sits one level up (on Cresva, `https://cresva.ai/api/storefront/trust/compare`). Authentication and rate limits are defined in [Discovery](./discovery.md#authentication-and-rate-limits).

## Endpoints

| Method | Path | Key | Description |
|--------|------|-----|-------------|
| `GET` | `/trust` | none | The storefront's trust score, tier and components |
| `GET` | `/trust/compare?brands={id},{id}` | none | Compare 2 to 5 storefronts (no storefront in the path) |
| `GET` | `/trust/network` | none | The storefront's network trust |
| `GET` | `/trust/network/category` | none | The storefront's rank in its category |
| `POST` | `/trust/network/compare` | none | Compare up to 10 storefronts' network trust |
| `GET` | `/trust/signals` | none | The storefront's latest 50 trust signals |
| `POST` | `/feedback` | secret key | Submit feedback on a completed transaction |
| `GET` | `/feedback` | none | The storefront's feedback summary |

## Trust Score Model

### Components and Weights

The score is a weighted average of seven components, each measured on a 0 to 100 scale:

| Component (API name) | Weight |
|----------------------|--------|
| `data_accuracy` | 20% |
| `fulfillment_speed` | 20% |
| `return_rate` | 15% |
| `negotiation_fairness` | 15% |
| `response_reliability` | 10% |
| `dispute_record` | 10% |
| `customer_satisfaction` | 10% |

A component that has not been measured, or that does not apply because the merchant has a capability switched off, is left out, and the remaining weights are re-weighted to sum to one:

```
score = sum(component * weight, over measured components)
      / sum(weight, over measured components)
```

The score is rounded to one decimal and bounded to 0 to 100. When nothing is measured the score is `null`. `measured_weight` is the fraction of the total weight that was measured (0 to 1).

### Trust Tiers

| Tier | Score |
|------|-------|
| `platinum` | 90 and above |
| `gold` | 75 and above |
| `silver` | 60 and above |
| `bronze` | 40 and above |
| `unrated` | below 40, no score, or provisional |

A score is **provisional** for one of three reasons, given in `provisional_reason`: `seeded` (a demonstration storefront whose components were seeded, not measured), `no_completed_transaction` (no completed real transaction has been recorded for the storefront), or `thin_evidence` (less than half of the total weight is measured, `measured_weight` below 0.5). A provisional score is published but carries no tier: its tier is `unrated`. `unrated` is the absence of a tier, not a low one.

### What Trust Gates

Nothing in the protocol is gated by trust tier. Which endpoints a storefront answers is decided by the merchant's own switches and plan (see [Discovery](./discovery.md#authentication-and-rate-limits)).

## GET /trust

### Response

```json
{
  "brand_id": "acme",
  "brand_name": "Acme Outdoor",
  "score": 82.4,
  "unweighted_score": 80.1,
  "tier": "gold",
  "tier_reason": null,
  "trend": "stable",
  "badges": ["Fast Shipper", "Zero Disputes"],
  "components": {
    "data_accuracy": 96,
    "fulfillment_speed": 97.5,
    "return_rate": 88,
    "negotiation_fairness": null,
    "response_reliability": 99.2,
    "dispute_record": 100,
    "customer_satisfaction": null
  },
  "measured_components": {
    "data_accuracy": true,
    "fulfillment_speed": true,
    "return_rate": true,
    "negotiation_fairness": false,
    "response_reliability": true,
    "dispute_record": true,
    "customer_satisfaction": false
  },
  "not_applicable_components": {
    "negotiation_fairness": "string (the reason)"
  },
  "measured_weight": 0.75,
  "provisional": false,
  "provisional_reason": null,
  "seeded": false,
  "verified_transactions": 12,
  "member_since": "2026-04-30T00:00:00.000Z",
  "calculated_at": "2026-12-01T06:00:00.000Z",
  "rule_version": "string",
  "certification": {
    "level": "string",
    "certificate_id": "string",
    "valid_until": "string (ISO 8601)",
    "verified_url": "string (URL)"
  },
  "_cache": "hit"
}
```

| Field | Description |
|-------|-------------|
| `score` | The weighted score, or `null`. |
| `unweighted_score` | The overall score the scoring job stored at `calculated_at`; `null` on a seeded storefront. |
| `trend` | `improving`, `stable` or `declining` against the previous score weighed by the same rule, or `null` when there is no such score. |
| `tier` / `tier_reason` | The tier, and when it is `unrated`, why. |
| `components` | Each component's value, or `null` when unmeasured. |
| `measured_components` | Whether each component was measured. |
| `not_applicable_components` | Components that cannot be earned because a capability is off, with the reason. |
| `seeded` | `true` on a seeded demo storefront, whose score is not presented as measured. |
| `verified_transactions` | Completed transactions, excluding test runs; `null` on a seeded storefront. |
| `certification` | The active certificate, or `null`. |

A storefront with no score yet returns `score: null`, `tier: "unrated"`, empty `components`, and `message: "Trust score not yet calculated"`. Responses are cached for up to an hour.

### Example

```bash
curl "https://cresva.ai/api/storefront/acme/trust"
```

## GET /trust/compare

Compare 2 to 5 storefronts. This endpoint takes no storefront in its path and needs no key; it is limited per caller address.

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `brands` | string | REQUIRED | 2 to 5 comma-separated storefront ids |

### Response

```json
{
  "brands": [
    {
      "brand_id": "acme",
      "brand_name": "Acme Outdoor",
      "score": 82.4,
      "tier": "gold",
      "trend": "stable",
      "badges": ["Fast Shipper"],
      "components": { "data_accuracy": 96, "...": "..." },
      "measured_weight": 0.75,
      "provisional": false,
      "member_since": "2026-04-30T00:00:00.000Z",
      "rank": 1
    },
    {
      "brand_id": "globex",
      "brand_name": null,
      "score": null,
      "tier": "unrated",
      "badges": [],
      "member_since": null,
      "rank": 2
    }
  ],
  "compared_at": "2026-12-01T10:00:00.000Z",
  "brands_compared": 2,
  "_cache": "miss"
}
```

Storefronts are ranked by score, highest first. A storefront with no score, or that has not published a storefront, is returned with `score: null` and `tier: "unrated"`.

### Example

```bash
curl "https://cresva.ai/api/storefront/trust/compare?brands=acme,globex"
```

## Network Trust

### GET /trust/network

```json
{
  "network_trust": {
    "score": 81.2,
    "tier": "gold",
    "compound_factor": 1.05,
    "category_baseline": 64,
    "network_rank": {},
    "verified_platforms": 2,
    "total_platforms": 3,
    "total_signals": 140,
    "platform_scores": [
      { "platform": "string", "score": 80, "transactions": 12, "avg_feedback": 4.5, "last_activity": "string" }
    ],
    "calculated_at": "string (ISO 8601)"
  }
}
```

`network_trust` is `null` (with a `message`) when no network data exists. The network tier is on its own scale:

| Network tier | Network score |
|--------------|---------------|
| `new` | storefront first seen less than 30 days ago, whatever its score |
| `diamond` | 95 and above |
| `platinum` | 85 and above |
| `gold` | 70 and above |
| `silver` | 50 and above |
| `bronze` | below 50 |

### GET /trust/network/category

```json
{
  "category": "string",
  "your_rank": 3,
  "your_score": 81.2,
  "total_brands": 14,
  "category_average": 66.5,
  "top_score": 92.1,
  "distribution": {}
}
```

### POST /trust/network/compare

Body: `{ "brandIds": ["string"] }`, 1 to 10 storefront ids. Response: `{ "comparison": ... }`.

### GET /trust/signals

```json
{
  "signals": [ { "type": "string", "platform": "string", "value": "number", "timestamp": "string" } ],
  "total": 50
}
```

## POST /feedback

Submit feedback on a completed transaction. Requires a secret key; otherwise `403`.

### Request Body

```json
{
  "transaction_id": "string (REQUIRED)",
  "ratings": {
    "product_accuracy": "number 1 to 5 (REQUIRED)",
    "fulfillment_speed": "number 1 to 5 (REQUIRED)",
    "packaging_quality": "number 1 to 5 (REQUIRED)",
    "overall_satisfaction": "number 1 to 5 (REQUIRED)"
  },
  "agent_platform": "string (OPTIONAL, default \"unknown\")",
  "issues": ["string (OPTIONAL)"],
  "comment": "string (OPTIONAL, stored up to 500 characters)"
}
```

### Response

```json
{ "success": true }
```

The transaction MUST belong to this storefront and be `completed_txn` or have fulfilment status `delivered_fulfillment`; otherwise `400` with `"Transaction not found or not completed"`. Only one feedback is accepted per transaction; a second returns `400` with `"Feedback already submitted for this transaction"`. A missing or out-of-range rating returns `400`.

### Example

```bash
curl -X POST "https://cresva.ai/api/storefront/acme/feedback" \
  -H "Authorization: Bearer YOUR_SECRET_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "transaction_id": "cm4a7q1xz0003",
    "ratings": {
      "product_accuracy": 5,
      "fulfillment_speed": 4,
      "packaging_quality": 5,
      "overall_satisfaction": 5
    },
    "agent_platform": "example-agent",
    "issues": [],
    "comment": "Arrived as described."
  }'
```

## GET /feedback

The storefront's feedback summary, over its latest 500 feedback entries.

```json
{
  "totalFeedback": 12,
  "averages": {
    "productAccuracy": 4.7,
    "fulfillmentSpeed": 4.3,
    "packagingQuality": 4.8,
    "overallSatisfaction": 4.6
  },
  "issueFrequency": { "late_delivery": 2 }
}
```

With no feedback the response is `{"totalFeedback": 0, "averages": {}, "issueFrequency": {}}`.

## Federation

Federation is the design intent of OSP trust: scores that combine signals from every participating platform, so that no single platform controls a storefront's reputation. It is not yet running. Cresva is the only implementer, and `/trust/network` reports the platforms and signals Cresva itself has recorded. Platforms that join SHOULD share transaction completion and dispute signals at least daily, and MUST NOT inflate or deflate scores for competitive advantage.

## Requirements

1. Trust scores MUST be on a 0 to 100 scale and MUST be computed from the seven weighted components above, leaving out unmeasured or inapplicable components and re-weighting the rest.
2. Tiers MUST use the score minimums above. A provisional score (seeded, no completed real transaction, or less than half of the total weight measured) MUST be published as `unrated`.
3. A component that was not measured MUST be published as `null`, never as `0`.
4. A seeded demo storefront MUST be marked `seeded` and MUST NOT present its score as measured.
5. Feedback MUST be linked to a transaction of this storefront that is completed or delivered, and MUST be refused otherwise.
6. Feedback ratings MUST be numbers from 1 to 5.
7. Only one feedback entry is accepted per transaction.
8. Platforms MUST NOT expose raw trust signals that could identify individual transaction participants.
9. Trust score computation MUST be deterministic given the same inputs.
