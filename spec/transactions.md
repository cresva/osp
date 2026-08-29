# ACP Transactions Specification

**ACP Version**: 3.0
**Status**: Published draft

## Overview

The transactions specification defines how agents create, confirm, and manage purchases through ACP-compliant storefronts. Every transaction is a record of a sale between the buyer and the storefront; payment is made directly to the storefront's own payment processor, on the storefront's own rails. Cresva never holds, receives, routes, or moves funds at any point in the lifecycle below. This document defines the complete lifecycle from creation to completion or dispute resolution.

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/transactions` | Create a new transaction |
| `GET` | `/transactions/{id}` | Get transaction status |
| `POST` | `/transactions/{id}/confirm` | Confirm a transaction |
| `POST` | `/transactions/{id}/cancel` | Cancel a transaction |
| `POST` | `/transactions/{id}/dispute` | Dispute a transaction |
| `POST` | `/transactions/{id}/confirmation-window/confirm` | Close an optional confirmation window early (status only) |
| `POST` | `/transactions/{id}/confirmation-window/dispute` | Dispute during a confirmation window (status only) |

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
               |          |    | FAILED    |
               |          |    |           |
               |          |    +-----------+
               |          |
               |     Payment confirmed
               |     (by the storefront's own processor)
               |          |
               |    +-----v-----+
               |    |           |
               |    |   PAID    |
               |    |           |
               |    +-----+-----+
               |          |
               |    +-----+-----+
               |    |           |
          +----v----v+ +-----v-----+
          |          | |           |
          |CANCELLED | | COMPLETED |
          |          | |           |
          +----------+ +-----+-----+
                              |
                        +-----v-----+
                        |           |
                        | DISPUTED  |
                        |           |
                        +-----+-----+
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
| `pending` | Payment submitted to the storefront's own payment processor, being processed |
| `paid` | Payment confirmed by the storefront's own payment processor |
| `completed` | Transaction finalized (fulfillment complete or buyer confirmed receipt) |
| `cancelled` | Transaction cancelled before completion |
| `failed` | Payment processing failed |
| `disputed` | Buyer or storefront raised a dispute |
| `resolved` | Dispute resolved |

### Transitions

| From | To | Trigger |
|------|----|---------|
| `created` | `pending` | Payment submitted |
| `created` | `cancelled` | Agent cancels before payment |
| `pending` | `paid` | Payment confirmed by the storefront's own processor |
| `pending` | `failed` | Payment processing error |
| `pending` | `cancelled` | Agent cancels during processing |
| `paid` | `completed` | Agent confirms receipt, or storefront confirms fulfillment |
| `paid` | `disputed` | Agent or storefront disputes |
| `paid` | `cancelled` | Both parties agree to cancel; any refund is issued by the storefront on its own rails |
| `completed` | `disputed` | Agent or storefront disputes after completion |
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
  "confirmation_window": {
    "enabled": "boolean (OPTIONAL, default false)",
    "condition": "string (OPTIONAL)",
    "due_hours": "integer (OPTIONAL)"
  },
  "metadata": {
    "key": "value"
  },
  "idempotency_key": "string (REQUIRED)"
}
```

The `payment` object is submitted directly to this endpoint, which is the storefront's own API. The storefront's own payment processor charges the buyer; ACP does not define, and no ACP-compliant party other than the storefront's processor ever receives, this payment.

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
  "payment_reference": {
    "provider": "string (OPTIONAL, e.g. stripe, adyen, shop_pay)",
    "external_id": "string (OPTIONAL, the storefront processor's own reference for this payment)"
  },
  "shipping": {
    "method": "standard",
    "estimated_delivery": "2026-04-05T00:00:00Z"
  },
  "created_at": "2026-03-29T14:00:00Z",
  "expires_at": "2026-03-29T14:30:00Z"
}
```

`payment_reference` is a RECORD of where the payment happened, not a resource ACP or Cresva controls. It is OPTIONAL and MAY be omitted or filled in asynchronously once the storefront's processor confirms the charge.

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

Returns the full transaction object with current state and history.

```json
{
  "transaction_id": "txn_abc123",
  "status": "paid",
  "items": [ "..." ],
  "totals": { "..." },
  "payment_reference": {
    "provider": "stripe",
    "external_id": "pi_3P..."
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
      "status": "paid",
      "timestamp": "2026-03-29T14:01:00Z"
    }
  ],
  "created_at": "2026-03-29T14:00:00Z",
  "updated_at": "2026-03-29T14:01:00Z"
}
```

## POST /transactions/{id}/confirm

Confirm that the buyer has received the goods or is satisfied with the service.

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
  "status": "completed",
  "completed_at": "2026-04-02T10:00:00Z"
}
```

## POST /transactions/{id}/cancel

Cancel a transaction. Cancellation is only possible in `created`, `pending`, or `paid` states.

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

Any `refund` is issued by the storefront's own payment processor, directly to the buyer, on the storefront's own rails. ACP does not define a refund-processing mechanism; the `refund` object here is a RECORD of the storefront's own refund, not an action Cresva performs.

### Cancellation Rules

| Current State | Cancellation Allowed | Refund |
|--------------|---------------------|--------|
| `created` | Yes, by agent | No payment collected |
| `pending` | Yes, by agent | Full refund, issued by the storefront |
| `paid` | By mutual agreement only | Full refund, issued by the storefront |
| `completed` | No | Not applicable |

## POST /transactions/{id}/dispute

Raise a dispute on a transaction.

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
    "resolution_deadline": "2026-04-10T15:00:00Z"
  }
}
```

### Dispute Resolution Process

A dispute is a RECORD of a disagreement between the buyer and the storefront. Cresva holds no funds at any point in this process, so there is nothing for Cresva to release, freeze, or distribute; every resolution outcome below (a refund, a replacement, or no action) is carried out directly by the storefront, on the storefront's own rails.

1. The disputing party submits evidence and a requested resolution
2. The other party is notified and has 48 hours to respond
3. If both parties agree on a resolution, it is applied automatically
4. If no agreement is reached within 7 days, the dispute escalates to platform arbitration
5. The platform renders a decision and records the resolution
6. The storefront carries out the resolution (refund, replacement, or other agreed remedy) on its own rails

## Confirmation Window (Optional)

A storefront MAY offer transactions a confirmation window: an optional, status-only period after payment during which the buyer can confirm receipt early, or raise a dispute, before the window auto-closes on its own due date. STATUS ONLY: no funds move through Cresva at any point, at any status value, in this feature. This is a release-timing state machine on the transaction record, not fund custody, and it is entirely separate from the transaction's own `status` field defined above — a transaction with no confirmation window still moves through `created` → `pending` → `paid` → `completed` exactly as specified. A storefront that does not implement this feature simply never sets `confirmation_window.enabled`.

### `confirmation_window` object

| Field | Type | Description |
|-------|------|-------------|
| `enabled` | boolean | Whether this transaction has a confirmation window. Defaults to `false`. |
| `status` | string | One of `pending_confirmation`, `confirmed`, `disputed`. Present only when `enabled` is `true`. |
| `due_at` | string (ISO 8601) | When the window auto-closes to `confirmed` if the buyer takes no action. |

### POST /transactions/{id}/confirmation-window/confirm

Close a transaction's confirmation window early, before its due date. Requires the transaction to have `confirmation_window.enabled: true` and `confirmation_window.status: pending_confirmation`.

#### Response

```json
{
  "transaction_id": "txn_abc123",
  "confirmation_window": {
    "enabled": true,
    "status": "confirmed"
  }
}
```

### POST /transactions/{id}/confirmation-window/dispute

Raise a dispute during a transaction's confirmation window, moving it to `disputed`. This is distinct from `POST /transactions/{id}/dispute` above only in that it also closes the confirmation window; the same dispute-resolution process applies, and the same custody rule applies: Cresva records the dispute and its status, and holds nothing.

#### Request Body

```json
{
  "reason": "string (REQUIRED)",
  "evidence": "string (OPTIONAL)"
}
```

#### Response

```json
{
  "transaction_id": "txn_abc123",
  "confirmation_window": {
    "enabled": true,
    "status": "disputed"
  },
  "dispute_id": "disp_xyz789"
}
```

## Idempotency

All state-changing transaction endpoints MUST support idempotency.

- The `idempotency_key` MUST be included in the `POST /transactions` request body
- For other state-changing endpoints, the `Idempotency-Key` header SHOULD be used
- Storefronts MUST store idempotency keys for at least 24 hours
- A request with a previously used idempotency key MUST return the same response as the original request
- Storefronts MUST return `409 Conflict` if the same idempotency key is used with different request parameters

## Requirements

1. Storefronts that support transactions MUST implement `POST /transactions`, `GET /transactions/{id}`, and `POST /transactions/{id}/cancel`.
2. All transactions MUST include an `idempotency_key`.
3. Transaction state transitions MUST follow the state machine defined in this specification.
4. Storefronts MUST NOT allow invalid state transitions. Invalid transitions MUST return `422 Unprocessable Entity`.
5. Payment MUST be processed directly between the buyer and the storefront's own payment processor. No ACP-compliant party other than the storefront and its own processor MUST hold, receive, route, or move the funds involved in a transaction.
6. Dispute evidence MUST be preserved for at least 180 days after resolution.
7. All monetary values MUST be represented as strings with exactly two decimal places.
8. Transaction creation MUST fail if the referenced price hold, negotiation, or offer has expired. The storefront MUST return `410 Gone` in this case.
9. Storefronts MUST return the complete transaction history in `GET /transactions/{id}` responses.
10. Cancelled transactions with collected payments MUST have the storefront initiate a refund, on its own rails, within 24 hours.
11. The confirmation window is OPTIONAL. Storefronts MAY implement it, MAY omit it entirely, and MUST NOT hold, receive, route, or move funds through it at any status value; it is a release-timing status on the transaction record, not fund custody.
