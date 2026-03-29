# ACP Discovery Specification

**ACP Version**: 2.0
**Status**: Candidate Recommendation

## Overview

Discovery is the entry point for all ACP interactions. A storefront publishes a JSON document at a well-known URL that describes its capabilities, endpoints, and trust status. Agents use this document to determine what the storefront supports and how to interact with it.

## Discovery Endpoint

```
GET /.well-known/acp.json
```

The discovery document MUST be served at `/.well-known/acp.json` relative to the storefront's root domain. The document MUST be publicly accessible without authentication.

### Response

**Content-Type**: `application/json`
**Status**: `200 OK`

### Discovery Document Schema

```json
{
  "acp_version": "string (REQUIRED)",
  "storefront": {
    "name": "string (REQUIRED)",
    "description": "string (REQUIRED)",
    "url": "string (REQUIRED)",
    "logo": "string (OPTIONAL)",
    "categories": ["string"] ,
    "currency": "string (REQUIRED, ISO 4217)",
    "locale": "string (REQUIRED, BCP 47)"
  },
  "endpoints": {
    "products": "string (REQUIRED)",
    "search": "string (REQUIRED)",
    "query": "string (OPTIONAL)",
    "pricing": "string (OPTIONAL)",
    "negotiate": "string (OPTIONAL)",
    "transactions": "string (OPTIONAL)",
    "trust": "string (OPTIONAL)",
    "health": "string (REQUIRED)"
  },
  "capabilities": {
    "negotiation": "boolean",
    "escrow": "boolean",
    "bundles": "boolean",
    "personalization": "boolean",
    "real_time_inventory": "boolean"
  },
  "trust": {
    "score": "number (0.0-1.0)",
    "tier": "string (new|verified|trusted|premium)",
    "verified": "boolean",
    "transaction_count": "integer"
  },
  "rate_limits": {
    "requests_per_minute": "integer",
    "requests_per_day": "integer"
  }
}
```

## Field Definitions

### `acp_version` (REQUIRED)

The ACP specification version that the storefront implements. MUST be a valid ACP version string. The current version is `"2.0"`.

### `storefront` (REQUIRED)

Metadata about the storefront.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | REQUIRED | Human-readable name of the storefront |
| `description` | string | REQUIRED | Brief description of the storefront and its products |
| `url` | string | REQUIRED | Canonical URL of the storefront |
| `logo` | string | OPTIONAL | URL to the storefront's logo image |
| `categories` | string[] | RECOMMENDED | Product categories offered by the storefront |
| `currency` | string | REQUIRED | Default currency code (ISO 4217) |
| `locale` | string | REQUIRED | Default locale (BCP 47) |

### `endpoints` (REQUIRED)

Relative or absolute URLs for each ACP endpoint the storefront supports. Relative URLs are resolved against the storefront's `url` field.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `products` | string | REQUIRED | Product listing endpoint |
| `search` | string | REQUIRED | Product search endpoint |
| `query` | string | OPTIONAL | Structured agent query endpoint |
| `pricing` | string | OPTIONAL | Dynamic pricing endpoint |
| `negotiate` | string | OPTIONAL | Negotiation endpoint |
| `transactions` | string | OPTIONAL | Transaction endpoint |
| `trust` | string | OPTIONAL | Trust score endpoint |
| `health` | string | REQUIRED | Health check endpoint |

### `capabilities` (RECOMMENDED)

Boolean flags indicating which optional features the storefront supports. If a capability is not listed, agents SHOULD assume it is `false`.

| Field | Type | Description |
|-------|------|-------------|
| `negotiation` | boolean | Storefront supports price negotiation |
| `escrow` | boolean | Storefront supports escrowed transactions |
| `bundles` | boolean | Storefront supports product bundles |
| `personalization` | boolean | Storefront supports personalized results |
| `real_time_inventory` | boolean | Product availability is updated in real time |

### `trust` (RECOMMENDED)

The storefront's current trust status in the ACP network.

| Field | Type | Description |
|-------|------|-------------|
| `score` | number | Trust score from 0.0 to 1.0 |
| `tier` | string | Trust tier: `new`, `verified`, `trusted`, or `premium` |
| `verified` | boolean | Whether the storefront has been verified by a platform |
| `transaction_count` | integer | Total transactions completed across all platforms |

### `rate_limits` (RECOMMENDED)

Rate limit information for agents. Agents SHOULD respect these limits. Storefronts MAY enforce limits per-agent or globally.

| Field | Type | Description |
|-------|------|-------------|
| `requests_per_minute` | integer | Maximum requests per minute |
| `requests_per_day` | integer | Maximum requests per day |

## Example Response

```json
{
  "acp_version": "2.0",
  "storefront": {
    "name": "Example Brand",
    "description": "Premium sustainable fashion",
    "url": "https://example.com",
    "logo": "https://example.com/logo.png",
    "categories": ["fashion", "apparel", "sustainable"],
    "currency": "USD",
    "locale": "en-US"
  },
  "endpoints": {
    "products": "/api/storefront/products",
    "search": "/api/storefront/search",
    "query": "/api/storefront/query",
    "pricing": "/api/storefront/pricing",
    "negotiate": "/api/storefront/negotiate",
    "transactions": "/api/storefront/transactions",
    "trust": "/api/storefront/trust",
    "health": "/api/storefront/health"
  },
  "capabilities": {
    "negotiation": true,
    "escrow": true,
    "bundles": true,
    "personalization": true,
    "real_time_inventory": true
  },
  "trust": {
    "score": 0.87,
    "tier": "trusted",
    "verified": true,
    "transaction_count": 12450
  },
  "rate_limits": {
    "requests_per_minute": 60,
    "requests_per_day": 10000
  }
}
```

## Requirements

1. The discovery document MUST be served at `/.well-known/acp.json`.
2. The discovery document MUST be accessible without authentication.
3. The response MUST use `Content-Type: application/json`.
4. The `acp_version` field MUST be present and MUST be a valid ACP version string.
5. The `storefront` object MUST include `name`, `description`, `url`, `currency`, and `locale`.
6. The `endpoints` object MUST include `products`, `search`, and `health`.
7. Endpoint URLs MAY be relative or absolute. Relative URLs MUST be resolved against the `storefront.url` value.
8. Storefronts SHOULD include the `capabilities` object. Agents MUST NOT assume a capability is supported unless it is explicitly declared as `true`.
9. Storefronts SHOULD include the `trust` object if they participate in the ACP trust network.
10. Storefronts SHOULD include the `rate_limits` object. Agents MUST respect declared rate limits.
11. The discovery document SHOULD be cacheable. Storefronts SHOULD set appropriate `Cache-Control` headers (RECOMMENDED: `max-age=3600`).
12. Storefronts MUST NOT require cookies, sessions, or API keys to access the discovery document.

## Error Responses

If the storefront does not support ACP, the `/.well-known/acp.json` path will return a `404 Not Found`. Agents MUST treat a 404 response as an indication that the domain does not support ACP.

If the discovery document is temporarily unavailable, the storefront SHOULD return `503 Service Unavailable` with a `Retry-After` header.
