# OSP Discovery Specification

**OSP Version**: 3.1
**Status**: Published draft

## Overview

Discovery is the entry point for all OSP interactions. A storefront publishes a JSON document at a well-known URL that names the storefront, the base URL of its API (`storefront_url`), the capabilities it answers, the currencies its catalogue is priced in, and the rate limits it enforces. Agents use this document to decide what to call and where.

A host MAY serve many storefronts (Cresva's host does). Such a host selects one storefront with the `brand` query parameter, and answers a request that names no storefront with a platform document that explains how to address one.

## Discovery Endpoint

```
GET /.well-known/osp.json
GET /.well-known/osp.json?brand={brandId}
```

The discovery document MUST be served at `/.well-known/osp.json`. It MUST be publicly accessible without authentication.

On a multi-storefront host:

- With `?brand={brandId}`, the host returns that storefront's document (`type: "storefront"`). A `brandId` consists of letters, digits, underscore and hyphen.
- With no `brand`, the host returns a platform document (`type: "platform"`, see below). This is a `200`, not an error.
- A `brand` that is malformed, does not exist, or has not published a storefront returns `404` with error code `brand_not_found`. The three cases are answered identically, so the response does not reveal whether a storefront id exists.

**Storefronts that previously published at `/.well-known/acp.json` SHOULD continue to serve the identical document at that address indefinitely.** A well-known document is fetched by path and never by following a link, so an agent that discovered a storefront before the rename has no way to learn the new address. Cresva serves `/.well-known/acp.json` as a byte-identical copy of `/.well-known/osp.json`, not as a redirect. Agents SHOULD request `/.well-known/osp.json` first and fall back to `/.well-known/acp.json`.

### Response

**Content-Type**: `application/json`
**Status**: `200 OK`
**Headers**: `Cache-Control: public, max-age=3600, s-maxage=3600`, `Access-Control-Allow-Origin: *`, and `X-OSP-Version` / `X-ACP-Version` carrying the dated wire revision (see below).

### Storefront Document Schema

```json
{
  "osp_version": "string (REQUIRED)",
  "acp_version": "string (deprecated alias of osp_version, same value)",
  "type": "\"storefront\" (REQUIRED)",
  "is_storefront": "true (REQUIRED)",
  "storefront_url": "string (REQUIRED, absolute URL)",
  "brand_id": "string (REQUIRED)",
  "brand_name": "string (REQUIRED)",
  "capabilities": ["string"],
  "supported_currencies": ["string (ISO 4217)"],
  "currencies_note": "string (present only when supported_currencies is empty)",
  "supported_languages": ["string"],
  "rate_limits": {
    "public": "string",
    "authenticated": "string",
    "anonymous": "string"
  },
  "documentation": "string (URL)"
}
```

## Field Definitions

### `osp_version` (REQUIRED)

The OSP specification version that the storefront implements. This is a CONFORMANCE CLAIM about the storefront, not a label. Cresva's storefronts currently emit `"3.0"`.

It is not the same fact as the dated wire revision sent in the `X-OSP-Version` and `X-ACP-Version` response headers (Cresva sends `2026-03-01` on every storefront response), and the two MUST NOT be reconciled with each other.

### `acp_version` (deprecated)

A deprecated alias of `osp_version`, carrying the identical value. Storefronts that published before the rename SHOULD emit both keys: a client written against the old key otherwise reads a document with no version in it. Agents SHOULD read `osp_version` and fall back to `acp_version`.

### `type` and `is_storefront` (REQUIRED)

`type` is `"storefront"` and `is_storefront` is `true`. They exist so an agent can tell a storefront document from a platform document (`"platform"` and `false`) without inferring it from absent fields.

### `storefront_url` (REQUIRED)

The absolute base URL of this storefront's API. Every per-storefront endpoint in this specification is a path under it, for example `{storefront_url}/search`. On Cresva it is `https://cresva.ai/api/storefront/{brandId}`.

### `brand_id` and `brand_name` (REQUIRED)

The storefront's id (the value accepted by `?brand=`) and its display name.

### `capabilities`

An array of capability names. Each name stands for an endpoint the storefront answers:

| Capability | Endpoint |
|------------|----------|
| `search` | `GET /search` |
| `recommend` | `GET /recommend` |
| `compare` | `GET /compare` |
| `negotiate` | `POST /negotiate` |
| `transact` | `POST /transactions` |

A capability whose endpoint does not answer MUST NOT be listed. `negotiate` is listed only while the merchant has negotiation switched on. Cresva's storefronts do not list `transact`, because `POST /transactions` is withdrawn there (see [Transactions](./transactions.md)). Agents MUST NOT assume a capability that is not listed.

### `supported_currencies` and `currencies_note`

The ISO 4217 codes the storefront's catalogue is priced in, read from the catalogue itself. When the list is empty, `currencies_note` says why (for example, that no catalogue has been published yet).

### `supported_languages`

Language codes the storefront answers in. Cresva's storefronts return `["en"]`.

### `rate_limits`

The limits the storefront enforces, as strings of the form `"<requests>/minute"`:

| Field | Applies to | Cresva value |
|-------|-----------|--------------|
| `public` | requests with a public key | `60/minute` |
| `authenticated` | requests with a secret key | `300/minute` |
| `anonymous` | requests with no key, per caller address | `10/minute` |

The figures MUST be the ones the limiter enforces. Agents SHOULD pace themselves to them.

### `documentation`

A URL for human-readable documentation.

## Platform Document

A multi-storefront host answers `/.well-known/osp.json` with no `brand` with a document describing the platform. It carries no storefront data and nothing from which storefronts could be enumerated.

```json
{
  "osp_version": "3.0",
  "acp_version": "3.0",
  "type": "platform",
  "is_storefront": false,
  "platform": { "name": "Cresva", "host": "cresva.ai", "multi_tenant": true },
  "message": "string",
  "catalogue": { "present": false, "reason": "string" },
  "addressing": {
    "descriptor_by_query": "https://cresva.ai/.well-known/osp.json?brand=<brandId>",
    "storefront_root": "https://cresva.ai/api/storefront/<brandId>",
    "openapi_by_query": "https://cresva.ai/.well-known/openapi.yaml?brand=<brandId>"
  },
  "brand_lookup": { "available": false, "endpoint": null, "reason": "string" },
  "documentation": "https://developers.cresva.ai/protocol/spec",
  "rate_limits": { "public": "60/minute", "authenticated": "300/minute", "anonymous": "10/minute" }
}
```

`brand_lookup.available` is `false`: there is no public endpoint that maps a domain to a storefront id. An agent holding only a merchant's domain asks the merchant for its storefront URL.

## Storefront Root

```
GET {storefront_url}
```

The storefront root returns an index of the storefront's endpoints. It is authenticated like any other storefront endpoint (see below), so it is served to anonymous callers under the anonymous limit.

```json
{
  "brand_id": "acme",
  "brand_name": "Acme Outdoor",
  "storefront_url": "https://cresva.ai/api/storefront/acme",
  "manifest_url": "https://cresva.ai/.well-known/osp.json?brand=acme",
  "supported_currencies": ["USD"],
  "catalogue": { "product_count": 42, "present": true, "reason": null },
  "capabilities": ["search", "recommend", "compare", "negotiate"],
  "endpoints": [
    {
      "name": "search",
      "method": "GET",
      "url": "https://cresva.ai/api/storefront/acme/search",
      "capability": "search",
      "description": "Keyword search across this brand's catalogue."
    }
  ]
}
```

`endpoints` lists only endpoints that answer; a withdrawn endpoint is left out.

## Authentication and Rate Limits

Every per-storefront endpoint accepts an API key for that storefront as a Bearer token:

```
Authorization: Bearer YOUR_API_KEY
```

Keys are issued per storefront and are of two kinds, public and secret, each in a live and a test form. The storefront resolves the caller as follows:

1. **A key is sent.** If it is an active key for this storefront, the request proceeds under that key's limit. If it is an active key for a different storefront, the response is `403` with error code `forbidden`. Any other key is `401` with error code `unauthorized`.
2. **No key, but a request vouched for by the storefront operator's own connector.** The request proceeds under a per-caller connector limit.
3. **No key.** The request proceeds under the anonymous per-address limit.

A storefront that has not been published answers every endpoint with `404` and error code `brand_not_found`.

Reads (catalogue, offers, bundles, trust, feedback summary, transaction status) are served to anonymous callers. Some endpoints require a key:

| Requirement | Endpoints |
|-------------|-----------|
| Any key (public or secret) | `POST /pricing` |
| Secret key | `POST /pricing/hold`, `GET /pricing/hold`, `POST /transactions/{id}/confirm`, `POST /transactions/{id}/cancel`, `POST /transactions/{id}/confirmation-window/confirm`, `POST /transactions/{id}/confirmation-window/dispute`, `POST /feedback` |

A request without the required key is refused: `POST /pricing` answers `401` when no key is sent, and the secret-key endpoints answer `403` when no secret key is sent (including when no key is sent at all).

The merchant's switches also gate some endpoints, whatever key is sent: `POST /negotiate`, `POST /offers/{id}/claim`, `GET /bundles`, `GET /bundles/for-product/{productId}` and the checkout session endpoints answer `403` when the merchant has not enabled them (error code `levers_not_enabled` where a code is given). Nothing is gated by the caller's or the storefront's trust tier.

Every storefront response carries `RateLimit-Limit`, `RateLimit-Remaining` and `RateLimit-Reset` (seconds until reset), and the same values as `X-RateLimit-Limit`, `X-RateLimit-Remaining` and `X-RateLimit-Reset` (a Unix timestamp). A request over its limit is answered `429` with error code `rate_limited` and a `Retry-After` header. When the storefront cannot verify its limit it refuses with `503` and error code `rate_limit_unavailable` rather than serving unlimited.

The discovery document itself is limited per caller address (and per storefront when one is named), and is refused the same way when the limit is exceeded.

## Example

```bash
curl "https://cresva.ai/.well-known/osp.json?brand=acme"
```

```json
{
  "osp_version": "3.0",
  "acp_version": "3.0",
  "type": "storefront",
  "is_storefront": true,
  "storefront_url": "https://cresva.ai/api/storefront/acme",
  "brand_id": "acme",
  "brand_name": "Acme Outdoor",
  "capabilities": ["search", "recommend", "compare", "negotiate"],
  "supported_currencies": ["USD"],
  "supported_languages": ["en"],
  "rate_limits": {
    "public": "60/minute",
    "authenticated": "300/minute",
    "anonymous": "10/minute"
  },
  "documentation": "https://developers.cresva.ai/protocol/spec"
}
```

## Requirements

1. The discovery document MUST be served at `/.well-known/osp.json`, and SHOULD also be served at `/.well-known/acp.json` by any storefront that previously published there.
2. The discovery document MUST be accessible without authentication, cookies or sessions.
3. The response MUST use `Content-Type: application/json`.
4. The `osp_version` field MUST be present. The `acp_version` alias, when present, MUST carry the identical value.
5. A storefront document MUST include `type`, `is_storefront`, `storefront_url`, `brand_id`, `brand_name` and `capabilities`.
6. `storefront_url` MUST be absolute, and every per-storefront endpoint MUST be served under it.
7. `capabilities` MUST list only capabilities whose endpoint answers. Agents MUST NOT assume a capability that is not listed.
8. `rate_limits` MUST state the limits actually enforced. Agents SHOULD respect them.
9. A multi-storefront host MUST answer a request naming no storefront with a document whose `type` is `"platform"` and whose `is_storefront` is `false`.
10. A request naming a malformed, unknown or unpublished storefront MUST return `404` with error code `brand_not_found`, identically for all three.
11. The discovery document SHOULD be cacheable (Cresva sends `Cache-Control: public, max-age=3600, s-maxage=3600`).

## Error Responses

A `404` from `/.well-known/osp.json` on a single-storefront host means the domain does not support OSP. On a multi-storefront host, a `404` with code `brand_not_found` means the named storefront is not available; the host itself still supports OSP.

If the discovery document cannot be produced, the host returns `500` with error code `internal_error`. When its rate limit is exceeded it returns `429` with a `Retry-After` header.
