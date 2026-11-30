# OSP Products Specification

**OSP Version**: 3.1
**Status**: Published draft

## Overview

The products specification defines how agents list, search, query, compare and read reviews of products in an OSP storefront. All paths are relative to the discovery document's `storefront_url` (for example `https://cresva.ai/api/storefront/acme`). Authentication and rate limits are defined in [Discovery](./discovery.md#authentication-and-rate-limits); every endpoint here is served to anonymous callers under the anonymous limit.

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/products` | List products, newest first, paginated |
| `GET` | `/products/{id}` | Get a single product |
| `GET` | `/search` | Keyword search |
| `POST` | `/query` | Structured agent query |
| `GET` | `/recommend?product_id={id}` | Products related to a product |
| `GET` | `/compare?ids={id},{id}` | Compare 2 to 5 products |
| `GET` | `/reviews/{id}` | Review summary for a product |

## Product Card

Listing, search, recommendation and compare responses carry product cards:

```json
{
  "id": "string",
  "title": "string or null",
  "title_unavailable_reason": "string or null",
  "price": {
    "amount": "number or null",
    "currency": "string (ISO 4217) or null",
    "formatted": "string or null"
  },
  "availability": "in_stock | out_of_stock",
  "rating": { "score": "number", "count": "integer" },
  "summary": "string",
  "attributes": { "key": "string or string[]" },
  "comparison_context": "string or null",
  "purchase_url": "string or null",
  "images": ["string (URL)"],
  "seeded": "true (present only on a demo storefront)"
}
```

| Field | Description |
|-------|-------------|
| `id` | Product identifier. |
| `title` | Product name, or `null` when the catalogue has none; `title_unavailable_reason` then says why. |
| `price` | `amount` is a number in `currency`; `formatted` is a display string such as `"$129.00"`. Any of the three is `null` when the catalogue does not record it. |
| `availability` | `in_stock` or `out_of_stock`. |
| `rating` | Review score and count, or `null` when there is no review summary or the storefront is a seeded demo. |
| `summary` | Short description written for agents. |
| `attributes` | Facts drawn from the storefront's knowledge graph. Keys used: `material`, `certifications`, `ingredients`, `best_for`, `use_cases`, `features`. |
| `comparison_context` | Filled by `/compare`; otherwise `null`. |
| `purchase_url` | Where the product can be bought on the merchant's own site, or `null`. |
| `images` | Image URLs. |
| `seeded` | Present and `true` when the storefront is a seeded demo, whose ratings and scores are not shown. |

### Meta Object

List responses carry a `meta` object:

```json
{
  "total": 42,
  "page": 1,
  "authority_score": 78.5,
  "response_time_ms": 84,
  "data_freshness": "2026-12-01T10:00:00.000Z"
}
```

`authority_score` is `null` when none has been computed or the storefront is a seeded demo (which also adds `"seeded": true`).

## GET /products

List the storefront's active products, newest first.

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `page` | integer | OPTIONAL | Page number, from 1 (default: 1) |
| `limit` | integer | OPTIONAL | Products per page (default: 20). Values are clamped to 1 to 50. |

### Response

```json
{
  "products": [ { "...product card..." } ],
  "meta": { "total": 42, "page": 1, "...": "..." }
}
```

`meta.total` is the number of active products in the catalogue.

### Example

```bash
curl "https://cresva.ai/api/storefront/acme/products?page=1&limit=2" \
  -H "Authorization: Bearer YOUR_API_KEY"
```

```json
{
  "products": [
    {
      "id": "cm3k9x2ab0001",
      "title": "Trail Runner 2",
      "title_unavailable_reason": null,
      "price": { "amount": 129, "currency": "USD", "formatted": "$129.00" },
      "availability": "in_stock",
      "rating": { "score": 4.6, "count": 213 },
      "summary": "Lightweight trail shoe with a recycled mesh upper.",
      "attributes": { "material": "recycled mesh", "use_cases": ["trail running"] },
      "comparison_context": null,
      "purchase_url": "https://acme-outdoor.com/products/trail-runner-2",
      "images": ["https://cdn.acme-outdoor.com/trail-runner-2.jpg"]
    }
  ],
  "meta": {
    "total": 42,
    "page": 1,
    "authority_score": 78.5,
    "response_time_ms": 84,
    "data_freshness": "2026-12-01T10:00:00.000Z"
  }
}
```

## GET /products/{id}

Get one product with its review details.

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | REQUIRED | Product id: letters, digits, underscore and hyphen |

### Response

```json
{
  "product": { "...product card..." },
  "review_details": {
    "summary": "string",
    "top_praises": ["string"],
    "top_complaints": ["string"],
    "agent_insights": "..."
  },
  "content_score": "number or null"
}
```

`review_details` is `null` when there is no review summary. On a seeded demo storefront `review_details` and `content_score` are `null` and a `note` says why.

A malformed id returns `400`. An id that is not in this storefront's catalogue returns `404` with `{"error": "This product is not in this brand's catalogue."}`.

## GET /search

Keyword search across the catalogue.

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `q` | string | REQUIRED | Search text, at least 2 characters |
| `limit` | integer | OPTIONAL | Results to return (default: 10). Values are clamped to 1 to 30. |
| `category` | string | OPTIONAL | Restrict to one category (up to 120 characters) |
| `price_max` | number | OPTIONAL | Upper price bound in the catalogue's currency. Refused with `400` when the catalogue is priced in more than one currency. |

### Response

```json
{
  "query": "trail shoe",
  "products": [
    { "...product card...", "relevance": 0.92, "partial_match": true }
  ],
  "note": "string (present when the result needs explaining)",
  "meta": { "...": "..." }
}
```

Each card carries a `relevance` score. A card that matches only some words of the query carries `"partial_match": true`, and whole-query matches come first. `note` explains an empty result for an unknown category (naming the categories the catalogue uses) or the presence of partial matches.

### Example

```bash
curl "https://cresva.ai/api/storefront/acme/search?q=trail+shoe&price_max=150"
```

## POST /query

Structured query for agents. The request names what the agent is looking for; the response explains how it was interpreted.

### Request Body

```json
{
  "protocol_version": "string (OPTIONAL)",
  "request_id": "string (OPTIONAL, up to 64 characters; generated when absent)",
  "agent": {
    "platform": "string (OPTIONAL)",
    "version": "string (OPTIONAL)",
    "session_id": "string (OPTIONAL)"
  },
  "query": {
    "text": "string (OPTIONAL, up to 500 characters)",
    "intent": "search | compare | recommend | detail | review | availability (OPTIONAL)",
    "filters": {
      "category": "string",
      "price_min": "number",
      "price_max": "number",
      "currency": "string",
      "in_stock": "boolean",
      "rating_min": "number (0 to 5)",
      "attributes": { "key": "string or string[]" }
    },
    "context": {
      "user_budget": "number",
      "user_preferences": ["string"],
      "previous_products_viewed": ["string"],
      "comparison_against": ["string (up to 5)"]
    }
  },
  "pagination": { "page": "integer (1 to 100)", "limit": "integer (1 to 50, default 20)", "cursor": "string" },
  "response": { "format": "full | summary | minimal", "include": ["string"], "language": "string" }
}
```

`query` is REQUIRED, and it MUST carry at least one of `text`, `intent` or `filters`. An unrecognised `intent` is ignored. The body is sanitised before use; a body containing disallowed patterns is refused with `400`.

### Response

```json
{
  "protocol_version": "string",
  "request_id": "string",
  "meta": {
    "brand": "string",
    "authority_score": "number or null",
    "total_results": "integer",
    "response_time_ms": "integer",
    "cache_status": "hit | miss | stale",
    "data_freshness": "string (ISO 8601)",
    "rate_limit": { "limit": "integer", "remaining": "integer", "reset": "integer" }
  },
  "results": [
    {
      "id": "string",
      "title": "string or null",
      "summary": "string",
      "description": "string",
      "price": { "amount": "number or null", "currency": "string or null", "formatted": "string or null" },
      "availability": { "status": "in_stock | low_stock | out_of_stock | preorder" },
      "rating": { "score": "number", "count": "integer" },
      "attributes": {},
      "agent_context": { "why_recommended": "string", "purchase_confidence": "number" },
      "urls": { "product": "string", "purchase": "string", "reviews": "string", "brand": "string" },
      "images": { "primary": "string" },
      "relevance_score": "number"
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total_pages": 1, "has_more": false },
  "query_interpretation": {
    "parsed_intent": "string",
    "applied_filters": {},
    "search_terms": ["string"]
  },
  "actions": {}
}
```

A validation failure returns `400` with `{"error": "Validation failed", "details": ["..."]}`.

### Example

```bash
curl -X POST "https://cresva.ai/api/storefront/acme/query" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "agent": { "platform": "example-agent", "session_id": "sess_8f2a" },
    "query": {
      "text": "waterproof trail shoe",
      "intent": "search",
      "filters": { "price_max": 150, "in_stock": true }
    },
    "pagination": { "limit": 5 }
  }'
```

## GET /recommend

Products related to a given product.

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `product_id` | string | REQUIRED | The product to start from |
| `type` | string | OPTIONAL | Relationship type: `similar_to` (default), `alternative_to`, `pairs_with`, `complement`, `upgrade_from`, `variant_of`, `good_for` |
| `limit` | integer | OPTIONAL | Results to return (default: 5). Values are clamped to 1 to 10. |

### Response

```json
{
  "source_product": "cm3k9x2ab0001",
  "recommendation_type": "similar_to",
  "products": [
    {
      "...product card...": "...",
      "relationship": { "type": "similar_to", "strength": 0.82, "reasoning": "string or null" }
    }
  ],
  "meta": { "...": "..." }
}
```

A missing or malformed `product_id` returns `400`.

## GET /compare

Compare two to five products from this storefront.

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `ids` | string | REQUIRED | 2 to 5 comma-separated, distinct product ids |

### Response

```json
{
  "products": [ { "...product card, with comparison_context filled..." } ],
  "not_in_catalogue": [ { "id": "string", "reason": "This product is not in this brand's catalogue." } ],
  "comparison": {
    "products_compared": 2,
    "highest_rated": { "id": "string", "score": 4.6 },
    "most_reviewed": { "id": "string", "count": 213 },
    "differences": [
      { "field": "price", "values": { "cm3k9x2ab0001": 129, "cm3k9x2ab0002": 149 } }
    ]
  },
  "meta": { "...": "..." }
}
```

`not_in_catalogue` is present only when some ids are not this storefront's products. `differences` lists each field whose value is not the same across the products. `highest_rated` and `most_reviewed` are `null` when no product has a rating. When fewer than two of the ids are in the catalogue, the response is `404` and names them.

## GET /reviews/{id}

The review summary for a product.

### Response

```json
{
  "product_id": "cm3k9x2ab0001",
  "average_rating": 4.6,
  "total_reviews": 213,
  "summary": "string",
  "top_praises": ["string"],
  "top_complaints": ["string"],
  "agent_insights": "...",
  "sentiment_breakdown": {},
  "analyzed_at": "2026-11-28T09:00:00.000Z"
}
```

Returns `404` with `{"error": "No reviews found"}` when the product has no review summary.

## Requirements

1. Storefronts MUST implement `GET /products` and `GET /search`. Storefronts SHOULD implement `GET /products/{id}`.
2. `POST /query` is OPTIONAL. A storefront that implements it MUST require `query` with at least one of `text`, `intent` or `filters`.
3. A product card MUST carry `id`, `price` and `availability`. A field the catalogue does not record MUST be `null` rather than invented; `title` is `null` with a `title_unavailable_reason` when the product has no name.
4. Prices MUST be numbers in the currency named beside them. A storefront MUST NOT compare a price bound against a catalogue priced in more than one currency.
5. `limit` values outside the allowed range are clamped, not refused: 1 to 50 for `/products`, 1 to 30 for `/search`, 1 to 10 for `/recommend`.
6. `/compare` MUST refuse fewer than 2 or more than 5 ids, and repeated ids, with `400`.
7. Endpoints that take a product id MUST answer only for products in this storefront's catalogue.
8. A seeded demo storefront MUST NOT present ratings, review summaries or scores as measured, and MUST mark its cards `seeded`.
9. All timestamps MUST use ISO 8601 format in UTC.
