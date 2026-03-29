# ACP Transactions Specification

**ACP Version**: 2.0
**Status**: Candidate Recommendation

## Overview

The transactions specification defines how agents create, confirm, and manage purchases through ACP-compliant storefronts. It includes escrow mechanics for transaction protection and defines the complete lifecycle from creation to completion or dispute resolution.

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/transactions` | Create a new transaction |
| `GET` | `/transactions/{id}` | Get transaction status |
| `POST` | `/transactions/{id}/confirm` | Confirm a transaction |
| `POST` | `/transactions/{id}/cancel` | Cancel a transaction |
| `POST` | `/transactions/{id}/escrow/release` | Release escrow funds |
| `POST` | `/transactions/{id}/escrow/dispute` | Dispute a transaction |

## Transaction State Machine

```
                    +-----------+
                    |           |
                    |  CREATED  |
                    |           |
                    +-----+-----+
                          |
                    Payment submitted
                          |
                    +-----v-----+
               +--->|           |---+
               |    |  PENDING  |   |
               |    |           |   |
               |    +-----+-----+   |
               |          |         |
          Buyer cancels   |    Payment fails
          (before         |         |
          confirmation)   |    +----v------+
               |          |    |           |
               |    +-----v--+ | FAILED    |
               |    |        | |           |
               |    |ESCROWED| +-----------+
               |    |        |
               |    +---+----+
               |        |
               |   +----+----+
               |   |         |
          +----v---v-+ +-----v-----+
          |          | |           |
          |CANCELLED | |CONFIRMED  |
          |          | |           |
          +----------+ +-----+-----+
                             |
                    +--------+--------+
                    |                 |
              +-----v-----+   +------v----+
              |           |   |           |
              | COMPLETED |   | DISPUTED  |
              |           |   |           |
              +-----------+   +-----+-----+
                                    |
                              +-----v-----+
                              |           |
                              | RESOLVED  |
                              |           |
                              +-----------+
```

### States

| State | Description |
|-------|-------------|
| `created` | Transaction initiated, awaiting payment |
| `pending` | Payment submitted, being processed |
| `escrowed` | Funds held in escrow, awaiting confirmation |
| `confirmed` | Buyer confirmed receipt/satisfaction |
| `completed` | Transaction finalized, escrow released |
| `cancelled` | Transaction cancelled before completion |
| `failed` | Payment processing failed |
| `disputed` | Buyer or seller raised a dispute |
| `resolved` | Dispute resolved |

### Transitions

| From | To | Trigger |
|------|----|---------|
| `created` | `pending` | Payment submitted |
| `created` | `cancelled` | Agent cancels before payment |
| `pending` | `escrowed` | Payment confirmed, funds held |
| `pending` | `failed` | Payment processing error |
| `pending` | `cancelled` | Agent cancels during processing |
| `escrowed` | `confirmed` | Agent confirms receipt |
| `escrowed` | `disputed` | Agent or storefront disputes |
| `escrowed` | `cancelled` | Both parties agree to cancel |
| `confirmed` | `completed` | Escrow released to storefront |
| `disputed` | `resolved` | Dispute resolution completed |

## POST /transactions

Create a new transaction.

### Request Body

```json
{
  "items": [
    {
      "product_id": "string (REQUIRED)",
      "variant_id": "string (OPTIONAL)",
      "quantity": "integer (REQUIRED)",
      "price": "string (REQUIRED)",
      "currency": "string (REQUIRED)"
    }
  ],
  "negotiation_id": "string (OPTIONAL)",
  "offer_claim_id": "string (OPTIONAL)",
  "price_hold_id": "string (OPTIONAL)",
  "shipping": {
    "method": "string (REQUIRED)",
    "address": {
      "line1": "string (REQUIRED)",
      "line2": "string (OPTIONAL)",
      "city": "string (REQUIRED)",
      "state": "string (OPTIONAL)",
      "postal_code": "string (REQUIRED)",
      "country": "string (REQUIRED, ISO 3166-1 alpha-2)"
    }
  },
  "payment": {
    "method": "string (REQUIRED)",
    "token": "string (REQUIRED)"
  },
  "metadata": {
    "key": "value"
  },
  "idempotency_key": "string (REQUIRED)"
}
```

### Response

```json
{
  "transaction_id": "txn_abc123",
  "status": "created",
  "items": [
    {
      "product_id": "prod_abc123",
      "variant_id": "var_white_10",
      "quantity": 1,
      "unit_price": "119.00",
      "total_price": "119.00",
      "currency": "USD"
    }
  ],
  "totals": {
    "subtotal": "119.00",
    "shipping": "9.99",
    "tax": "10.71",
    "total": "139.70",
    "currency": "USD"
  },
  "escrow": {
    "enabled": true,
    "amount": "139.70",
    "release_conditions": "buyer_confirmation",
    "auto_release_days": 14
  },
  "shipping": {
    "method": "standard",
    "estimated_delivery": "2026-04-05T00:00:00Z"
  },
  "created_at": "2026-03-29T14:00:00Z",
  "expires_at": "2026-03-29T14:30:00Z"
}
```

### Example

```bash
curl -X POST "https://example.com/api/storefront/transactions" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: idem_unique_123" \
  -d '{
    "items": [
      {
        "product_id": "prod_abc123",
        "variant_id": "var_white_10",
        "quantity": 1,
        "price": "119.00",
        "currency": "USD"
      }
    ],
    "negotiation_id": "neg_xyz789",
    "shipping": {
      "method": "standard",
      "address": {
        "line1": "123 Main St",
        "city": "San Francisco",
        "state": "CA",
        "postal_code": "94102",
        "country": "US"
      }
    },
    "payment": {
      "method": "card",
      "token": "pm_card_token_123"
    },
    "idempotency_key": "idem_unique_123"
  }'
```

## GET /transactions/{id}

Get the current status and details of a transaction.

### Response

Returns the full transaction object with current state, history, and escrow status.

```json
{
  "transaction_id": "txn_abc123",
  "status": "escrowed",
  "items": [ "..." ],
  "totals": { "..." },
  "escrow": {
    "enabled": true,
    "amount": "139.70",
    "status": "held",
    "held_at": "2026-03-29T14:01:00Z",
    "release_conditions": "buyer_confirmation",
    "auto_release_at": "2026-04-12T14:01:00Z"
  },
  "history": [
    {
      "status": "created",
      "timestamp": "2026-03-29T14:00:00Z"
    },
    {
      "status": "pending",
      "timestamp": "2026-03-29T14:00:02Z"
    },
    {
      "status": "escrowed",
      "timestamp": "2026-03-29T14:01:00Z"
    }
  ],
  "created_at": "2026-03-29T14:00:00Z",
  "updated_at": "2026-03-29T14:01:00Z"
}
```

## POST /transactions/{id}/confirm

Confirm that the buyer has received the goods or is satisfied with the service. This triggers escrow release.

### Request Body

```json
{
  "confirmation_type": "string (REQUIRED: receipt|satisfaction)",
  "message": "string (OPTIONAL)"
}
```

### Response

```json
{
  "transaction_id": "txn_abc123",
  "status": "confirmed",
  "escrow": {
    "status": "releasing",
    "release_initiated_at": "2026-04-02T10:00:00Z"
  }
}
```

## POST /transactions/{id}/cancel

Cancel a transaction. Cancellation is only possible in `created`, `pending`, or `escrowed` states.

### Request Body

```json
{
  "reason": "string (REQUIRED)",
  "requested_by": "string (REQUIRED: agent|storefront)"
}
```

### Response

```json
{
  "transaction_id": "txn_abc123",
  "status": "cancelled",
  "refund": {
    "amount": "139.70",
    "currency": "USD",
    "status": "processing",
    "estimated_completion": "2026-04-01T00:00:00Z"
  },
  "cancelled_at": "2026-03-30T09:00:00Z"
}
```

### Cancellation Rules

| Current State | Cancellation Allowed | Refund |
|--------------|---------------------|--------|
| `created` | Yes, by agent | No payment collected |
| `pending` | Yes, by agent | Full refund |
| `escrowed` | By mutual agreement only | Full refund from escrow |
| `confirmed` | No | Not applicable |
| `completed` | No | Not applicable |

## POST /transactions/{id}/escrow/release

Release escrowed funds to the storefront. This is typically triggered automatically after buyer confirmation, but can be called explicitly.

### Request Body

```json
{
  "release_type": "string (REQUIRED: full|partial)",
  "amount": "string (REQUIRED if partial)",
  "reason": "string (OPTIONAL)"
}
```

### Response

```json
{
  "transaction_id": "txn_abc123",
  "escrow": {
    "status": "released",
    "amount_released": "139.70",
    "released_at": "2026-04-02T10:05:00Z"
  },
  "status": "completed"
}
```

## POST /transactions/{id}/escrow/dispute

Raise a dispute on an escrowed transaction.

### Request Body

```json
{
  "reason": "string (REQUIRED)",
  "category": "string (REQUIRED: not_received|not_as_described|defective|other)",
  "evidence": [
    {
      "type": "string (text|image_url|document_url)",
      "content": "string"
    }
  ],
  "requested_resolution": "string (REQUIRED: full_refund|partial_refund|replacement|other)",
  "requested_by": "string (REQUIRED: agent|storefront)"
}
```

### Response

```json
{
  "transaction_id": "txn_abc123",
  "status": "disputed",
  "dispute": {
    "dispute_id": "disp_001",
    "category": "not_as_described",
    "status": "open",
    "opened_at": "2026-04-03T15:00:00Z",
    "resolution_deadline": "2026-04-10T15:00:00Z",
    "escrow_status": "frozen"
  }
}
```

### Dispute Resolution Process

1. The disputing party submits evidence and a requested resolution
2. The other party is notified and has 48 hours to respond
3. If both parties agree on a resolution, it is applied automatically
4. If no agreement is reached within 7 days, the dispute escalates to platform arbitration
5. The platform renders a decision and applies the resolution
6. Escrow funds are distributed according to the resolution

## Idempotency

All state-changing transaction endpoints MUST support idempotency.

- The `idempotency_key` MUST be included in the `POST /transactions` request body
- For other state-changing endpoints, the `Idempotency-Key` header SHOULD be used
- Storefronts MUST store idempotency keys for at least 24 hours
- A request with a previously used idempotency key MUST return the same response as the original request
- Storefronts MUST return `409 Conflict` if the same idempotency key is used with different request parameters

## Requirements

1. Storefronts that support transactions MUST implement `POST /transactions`, `GET /transactions/{id}`, and `POST /transactions/{id}/cancel`.
2. Storefronts that declare `escrow: true` MUST implement the escrow release and dispute endpoints.
3. All transactions MUST include an `idempotency_key`.
4. Transaction state transitions MUST follow the state machine defined in this specification.
5. Storefronts MUST NOT allow invalid state transitions. Invalid transitions MUST return `422 Unprocessable Entity`.
6. Escrow funds MUST be held in a segregated account. Storefronts MUST NOT commingle escrow funds with operating funds.
7. Escrow auto-release MUST occur after the configured period (default: 14 days) if the buyer does not confirm or dispute.
8. Dispute evidence MUST be preserved for at least 180 days after resolution.
9. All monetary values MUST be represented as strings with exactly two decimal places.
10. Transaction creation MUST fail if the referenced price hold, negotiation, or offer has expired. The storefront MUST return `410 Gone` in this case.
11. Storefronts MUST return the complete transaction history in `GET /transactions/{id}` responses.
12. Cancelled transactions with collected payments MUST initiate a refund within 24 hours.
