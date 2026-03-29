# ACP Products Specification

**ACP Version**: 2.0
**Status**: Candidate Recommendation

## Overview

The products specification defines how agents discover, search, and query products from ACP-compliant storefronts. It covers basic product listing, full-text search, and structured agent queries with intent.

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/products` | List products with pagination and filtering |
| `GET` | `/products/{id}` | Get a single product by ID |
| `GET` | `/search` | Full-text search with filters |
| `POST` | `/query` | Structured agent query with intent |
| `GET` | `/recommend/{id}` | Get recommendations for a product |
| `POST` | `/compare` | Compare multiple products |
| `GET` | `/reviews/{id}` | Get reviews for a product |

## Product Object Schema

```json
{
  "id": "string (REQUIRED)",
  "name": "string (REQUIRED)",
  "description": "string (REQUIRED)",
  "brand": "string (REQUIRED)",
  "category": "string (REQUIRED)",
  "subcategory": "string (OPTIONAL)",
  "price": {
    "amount": "string (REQUIRED)",
    "currency": "string (REQUIRED, ISO 4217)",
    "compare_at": "string (OPTIONAL)",
    "negotiable": "boolean (OPTIONAL)"
  },
  "images": [
    {
      "url": "string (REQUIRED)",
      "alt": "string (OPTIONAL)",
      "width": "integer (OPTIONAL)",
      "height": "integer (OPTIONAL)"
    }
  ],
  "attributes": {
    "key": "value"
  },
  "variants": [
    {
      "id": "string (REQUIRED)",
      "name": "string (REQUIRED)",
      "price": { "amount": "string", "currency": "string" },
      "available": "boolean",
      "attributes": { "key": "value" }
    }
  ],
  "availability": {
    "in_stock": "boolean (REQUIRED)",
    "quantity": "integer (OPTIONAL)",
    "lead_time_days": "integer (OPTIONAL)"
  },
  "rating": {
    "average": "number (0.0-5.0)",
    "count": "integer"
  },
  "tags": ["string"],
  "url": "string (OPTIONAL)",
  "created_at": "string (ISO 8601)",
  "updated_at": "string (ISO 8601)"
}
```

## GET /products

List products with pagination and optional filtering.

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `limit` | integer | OPTIONAL | Number of products to return (default: 20, max: 100) |
| `offset` | integer | OPTIONAL | Pagination offset (default: 0) |
| `category` | string | OPTIONAL | Filter by category |
| `min_price` | string | OPTIONAL | Minimum price filter |
| `max_price` | string | OPTIONAL | Maximum price filter |
| `in_stock` | boolean | OPTIONAL | Filter by availability |
| `sort` | string | OPTIONAL | Sort field: `price`, `rating`, `created_at`, `name` |
| `order` | string | OPTIONAL | Sort order: `asc` or `desc` (default: `asc`) |

### Response

```json
{
  "products": [
    { "...product object..." }
  ],
  "pagination": {
    "total": 342,
    "limit": 20,
    "offset": 0,
    "has_more": true
  }
}
```

### Example

```bash
curl "https://example.com/api/storefront/products?category=sneakers&max_price=200&limit=5" \
  -H "Authorization: Bearer YOUR_API_KEY"
```

```json
{
  "products": [
    {
      "id": "prod_abc123",
      "name": "EcoRunner Pro",
      "description": "Lightweight running shoe made from recycled ocean plastic",
      "brand": "Example Brand",
      "category": "sneakers",
      "price": {
        "amount": "129.00",
        "currency": "USD",
        "compare_at": "159.00",
        "negotiable": true
      },
      "images": [
        {
          "url": "https://example.com/images/ecorunner-pro.jpg",
          "alt": "EcoRunner Pro in white"
        }
      ],
      "attributes": {
        "material": "recycled ocean plastic",
        "sizes": ["7", "8", "9", "10", "11", "12"],
        "colors": ["white", "black", "sage"]
      },
      "availability": {
        "in_stock": true,
        "quantity": 847
      },
      "rating": {
        "average": 4.6,
        "count": 2341
      },
      "tags": ["sustainable", "running", "recycled"],
      "url": "https://example.com/products/ecorunner-pro",
      "created_at": "2026-01-15T10:00:00Z",
      "updated_at": "2026-03-28T14:30:00Z"
    }
  ],
  "pagination": {
    "total": 23,
    "limit": 5,
    "offset": 0,
    "has_more": true
  }
}
```

## GET /products/{id}

Get a single product by its unique identifier.

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | REQUIRED | Product identifier |

### Response

Returns a single product object. Returns `404 Not Found` if the product does not exist.

### Example

```bash
curl "https://example.com/api/storefront/products/prod_abc123" \
  -H "Authorization: Bearer YOUR_API_KEY"
```

## GET /search

Full-text search across the product catalog.

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `q` | string | REQUIRED | Search query string |
| `limit` | integer | OPTIONAL | Number of results (default: 20, max: 100) |
| `offset` | integer | OPTIONAL | Pagination offset (default: 0) |
| `category` | string | OPTIONAL | Filter by category |
| `min_price` | string | OPTIONAL | Minimum price |
| `max_price` | string | OPTIONAL | Maximum price |
| `in_stock` | boolean | OPTIONAL | Filter by availability |

### Response

```json
{
  "results": [
    {
      "product": { "...product object..." },
      "relevance": 0.95
    }
  ],
  "pagination": {
    "total": 15,
    "limit": 20,
    "offset": 0,
    "has_more": false
  },
  "query": "sustainable sneakers"
}
```

### Example

```bash
curl "https://example.com/api/storefront/search?q=sustainable+sneakers&max_price=150" \
  -H "Authorization: Bearer YOUR_API_KEY"
```

## POST /query

Structured agent query with intent, budget, and preferences. This endpoint is designed for AI agents to express complex requirements that go beyond keyword search.

### Request Body

```json
{
  "intent": "string (REQUIRED)",
  "query": "string (REQUIRED)",
  "budget": {
    "min": "string (OPTIONAL)",
    "max": "string (OPTIONAL)",
    "currency": "string (REQUIRED)"
  },
  "preferences": {
    "key": "value"
  },
  "context": {
    "agent_id": "string (OPTIONAL)",
    "session_id": "string (OPTIONAL)",
    "previous_queries": ["string"]
  },
  "limit": "integer (OPTIONAL, default: 10)"
}
```

### Intent Values

| Intent | Description |
|--------|-------------|
| `browse` | General exploration, no specific purchase intent |
| `research` | Comparing options, gathering information |
| `purchase` | Ready to buy, looking for the best match |
| `gift` | Shopping for someone else |
| `restock` | Repurchasing a known or similar product |

### Response

```json
{
  "results": [
    {
      "product": { "...product object..." },
      "match_score": 0.92,
      "match_reasons": [
        "Within budget",
        "Matches sustainability preference",
        "High customer rating"
      ]
    }
  ],
  "suggestions": [
    "Consider the EcoRunner Lite for a lower price point",
    "Bundle available: 15% off with matching socks"
  ],
  "query_id": "qry_xyz789"
}
```

### Example

```bash
curl -X POST "https://example.com/api/storefront/query" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "intent": "purchase",
    "query": "white running shoes, sustainable materials, good for marathons",
    "budget": {
      "max": "200.00",
      "currency": "USD"
    },
    "preferences": {
      "sustainability": true,
      "use_case": "marathon running"
    },
    "limit": 5
  }'
```

## GET /recommend/{id}

Get product recommendations based on a specific product.

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | REQUIRED | Product ID to base recommendations on |

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `limit` | integer | OPTIONAL | Number of recommendations (default: 5, max: 20) |
| `type` | string | OPTIONAL | Recommendation type: `similar`, `complementary`, `trending` |

### Response

```json
{
  "recommendations": [
    {
      "product": { "...product object..." },
      "type": "similar",
      "reason": "Same category with similar price point"
    }
  ],
  "source_product_id": "prod_abc123"
}
```

## POST /compare

Compare multiple products side by side.

### Request Body

```json
{
  "product_ids": ["string (REQUIRED, 2-10 items)"],
  "attributes": ["string (OPTIONAL)"]
}
```

### Response

```json
{
  "products": [
    { "...product object..." }
  ],
  "comparison": {
    "price_range": { "min": "99.00", "max": "159.00" },
    "common_attributes": ["material", "sizes"],
    "differentiators": [
      {
        "attribute": "weight",
        "values": { "prod_abc123": "280g", "prod_def456": "310g" }
      }
    ]
  }
}
```

## GET /reviews/{id}

Get reviews for a specific product.

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | REQUIRED | Product ID |

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `limit` | integer | OPTIONAL | Number of reviews (default: 10, max: 50) |
| `offset` | integer | OPTIONAL | Pagination offset |
| `sort` | string | OPTIONAL | Sort by: `recent`, `rating_high`, `rating_low`, `helpful` |

### Response

```json
{
  "reviews": [
    {
      "id": "rev_001",
      "rating": 5,
      "title": "Best running shoes I have ever owned",
      "body": "Comfortable from day one. The recycled material feels premium.",
      "author": "Verified Buyer",
      "created_at": "2026-03-15T08:00:00Z",
      "helpful_count": 42,
      "verified_purchase": true
    }
  ],
  "summary": {
    "average_rating": 4.6,
    "total_reviews": 2341,
    "rating_distribution": {
      "5": 1450,
      "4": 580,
      "3": 200,
      "2": 71,
      "1": 40
    }
  },
  "pagination": {
    "total": 2341,
    "limit": 10,
    "offset": 0,
    "has_more": true
  }
}
```

## Requirements

1. Storefronts MUST implement `GET /products` and `GET /search`.
2. Storefronts SHOULD implement `GET /products/{id}`.
3. The `POST /query` endpoint is OPTIONAL but RECOMMENDED for storefronts that support agent interactions.
4. All product responses MUST include the `id`, `name`, `description`, `brand`, `category`, and `price` fields.
5. Pagination MUST be supported on all list endpoints. The default page size SHOULD be 20.
6. The `limit` parameter MUST NOT exceed 100. Storefronts MUST return an error if a higher value is requested.
7. Search results SHOULD include a `relevance` score between 0.0 and 1.0.
8. Query results SHOULD include `match_score` and `match_reasons` to explain why each product was returned.
9. Product prices MUST be represented as strings with exactly two decimal places.
10. The `availability.in_stock` field MUST reflect current inventory status. Storefronts that support `real_time_inventory` MUST update this field within 60 seconds of inventory changes.
11. All timestamps MUST use ISO 8601 format in UTC.
12. Storefronts MUST return `404 Not Found` for invalid product IDs.

## Authentication

All product endpoints (except discovery) require authentication. Agents MUST include a valid API key in the `Authorization` header using the Bearer scheme:

```
Authorization: Bearer YOUR_API_KEY
```

Storefronts MUST return `401 Unauthorized` for requests without valid authentication and `403 Forbidden` for requests that are authenticated but not authorized for the requested resource.
