# OSP Transactions Specification

**OSP Version**: 3.1
**Status**: Published draft

## Overview

The transactions specification defines how an agent turns a basket into an order with the merchant, and how the resulting transaction record is read, confirmed, cancelled and disputed. Every transaction is a record of a sale between the buyer and the storefront; payment is made directly to the storefront's own payment processor, on the storefront's own rails. Cresva never holds, receives, routes, or moves funds at any point in the lifecycle below.

All paths are relative to the discovery document's `storefront_url`. Authentication and rate limits are defined in [Discovery](./discovery.md#authentication-and-rate-limits).

## Endpoints

| Method | Path | Key | Description |
|--------|------|-----|-------------|
| `POST` | `/checkout/sessions` | none | Open a checkout session priced from the catalogue |
| `POST` | `/checkout/sessions/{id}/complete` | none | Complete a session: create an unpaid order with the merchant |
| `GET` | `/checkout/sessions/{id}/status` | none | Read a session and whether it has been paid |
| `POST` | `/transactions` | secret key | Create a transaction (withdrawn on Cresva, see below) |
| `GET` | `/transactions/{id}` | none | Get a transaction |
| `POST` | `/transactions/{id}/confirm` | secret key | Move a transaction to `confirmed_txn` |
| `POST` | `/transactions/{id}/cancel` | secret key | Cancel a transaction |
| `POST` | `/transactions/{id}/confirmation-window/confirm` | secret key | Close an optional confirmation window early (status only) |
| `POST` | `/transactions/{id}/confirmation-window/dispute` | secret key | Dispute during a confirmation window (status only) |

There is no other dispute route.

## Transaction State Machine

The `status` of a transaction is returned exactly as stored, with the `_txn` suffix.

The main path, with the branches listed in the transitions table below:

```
created_txn --> confirmed_txn --> paid_txn --> fulfilling_txn --> completed_txn
     |                                ^
     +--------------------------------+   (created_txn may go straight to paid_txn)

branches:  cancelled_txn   from created_txn, confirmed_txn, paid_txn
           refunded_txn    from paid_txn, fulfilling_txn, completed_txn, disputed_txn
           disputed_txn    from fulfilling_txn, completed_txn; returns to completed_txn
```

### States

| State | Description |
|-------|-------------|
| `created_txn` | Transaction recorded, not yet confirmed or paid |
| `confirmed_txn` | Confirmed by the agent before payment |
| `paid_txn` | The storefront's own processor reported the payment |
| `fulfilling_txn` | The merchant is fulfilling the order |
| `completed_txn` | Fulfilment complete |
| `cancelled_txn` | Cancelled before completion |
| `refunded_txn` | Refunded by the storefront, on its own rails |
| `disputed_txn` | A dispute was raised |

### Transitions

| From | Allowed to |
|------|-----------|
| `created_txn` | `confirmed_txn`, `paid_txn`, `cancelled_txn` |
| `confirmed_txn` | `paid_txn`, `cancelled_txn` |
| `paid_txn` | `fulfilling_txn`, `cancelled_txn`, `refunded_txn` |
| `fulfilling_txn` | `completed_txn`, `refunded_txn`, `disputed_txn` |
| `completed_txn` | `disputed_txn`, `refunded_txn` |
| `disputed_txn` | `refunded_txn`, `completed_txn` |

Two further moves happen outside the table: a confirmation-window dispute moves a transaction to `disputed_txn` from whatever state it is in, and a transaction left in `created_txn` for 24 hours is cancelled automatically with the reason "Auto-expired: not confirmed within 24 hours".

## Checkout Sessions

A checkout session is how an agent places an order. The session holds the lines, priced from the catalogue under the merchant's pricing rules at the moment they are added; any price in the request is ignored. Completing a session creates an **unpaid** order with the merchant and returns a link where the buyer pays the merchant directly. Cresva takes no payment.

All three session endpoints answer `403` with code `levers_not_enabled` when the merchant has not enabled agent checkout.

### POST /checkout/sessions

The body is either a list of items, or one agreed outcome to turn into lines:

```json
{
  "items": [
    { "productId": "string (REQUIRED)", "quantity": "number (REQUIRED)", "variantId": "string (OPTIONAL)" }
  ],
  "context": { "loyalty_tier": "string (OPTIONAL)", "budget": "number (OPTIONAL)" }
}
```

```json
{ "negotiationId": "string" }
{ "bundleId": "string" }
{ "offerClaimId": "string" }
```

`items` holds at most 50 lines. Only `productId`, `quantity` and `variantId` are read from each item. A session from an outcome is priced at the agreed total of that negotiation, bundle or claimed offer.

Response (`201 Created`, or `200` when the session is refused):

```json
{
  "session": {
    "id": "string",
    "status": "open | refused",
    "source": "negotiation | bundle | offer (outcome sessions only)",
    "lines": [
      {
        "productId": "string",
        "title": "string",
        "unitPrice": "number",
        "currency": "string",
        "quantity": "number",
        "lineTotal": "number",
        "externalProductId": "string or null"
      }
    ],
    "refusedLines": [ { "productId": "string", "reason": "string" } ],
    "subtotal": "number or null",
    "currency": "string or null",
    "refusalReason": "string or null"
  },
  "payment": {
    "taken": false,
    "note": "Completing this session places an UNPAID order. Cresva does not take payment; the merchant collects it."
  }
}
```

A session whose lines disagree on currency is refused as a whole.

### POST /checkout/sessions/{id}/complete

Optional body: `{ "email": "string" }`.

```json
{
  "session": { "id": "string", "status": "complete" },
  "order": {
    "shopifyOrderId": "string or null",
    "draftOrderId": "string",
    "name": "string",
    "financialStatus": "string",
    "alreadyPlaced": false
  },
  "payment": {
    "taken": false,
    "method": "merchant_checkout",
    "invoice_url": "string or null",
    "note": "string",
    "status_url": "/api/storefront/{brandId}/checkout/sessions/{id}/status"
  }
}
```

The response is `201` when the order is created and `200` when the session was already completed. The buyer pays at `invoice_url`, on the merchant's own checkout. An unknown session returns `404` (code `not_found`), a refused one `403` (code `refused`), and a failure to create the order `502` (code `order_failed`).

### GET /checkout/sessions/{id}/status

```json
{
  "session": { "id": "string", "status": "open | complete | refused | failed | expired", "completed_at": "string or null" },
  "order": { "shopifyDraftOrderId": "string or null", "shopifyOrderId": "string or null", "reference": "string or null" },
  "payment": {
    "taken": false,
    "paid": false,
    "paid_at": null,
    "transaction_status": "string or null",
    "poll_after_seconds": 5,
    "note": "string"
  }
}
```

`paid` is `true` only when the transaction is `paid_txn` with a payment time, which is set when the merchant's platform reports the order paid. `taken` is always `false`.

## POST /transactions

Create a transaction directly, with a secret key.

### Request Body

```json
{
  "items": [
    {
      "product_id": "string (REQUIRED)",
      "title": "string (OPTIONAL)",
      "quantity": "number (OPTIONAL, default 1)",
      "unit_price": "number",
      "original_price": "number (OPTIONAL)",
      "discount": "number (OPTIONAL)",
      "line_total": "number (OPTIONAL)"
    }
  ],
  "buyer": {
    "session_id": "string (REQUIRED)",
    "platform": "string (OPTIONAL)",
    "user_id": "string (OPTIONAL)"
  },
  "currency": "string (REQUIRED, three-letter ISO 4217 code)",
  "total": "number (OPTIONAL, default the sum of line totals)",
  "discount": "number (OPTIONAL)",
  "source": { "type": "string (OPTIONAL)", "id": "string (OPTIONAL)" },
  "confirmation_window": {
    "enabled": "boolean (OPTIONAL, default false)",
    "condition": "string (OPTIONAL)",
    "due_hours": "integer (OPTIONAL, default 48)"
  }
}
```

### Response (`201 Created`)

```json
{
  "transaction_id": "string",
  "order_reference": "string",
  "status": "created",
  "transaction_url": "https://cresva.ai/api/storefront/{brandId}/transactions/{id}"
}
```

### On Cresva: withdrawn

Cresva's storefront answers `POST /transactions` with `410 Gone`, because the route priced orders from the request body rather than from the catalogue. It does not list the `transact` capability. The response names what still works:

```json
{
  "error": {
    "code": "gone",
    "message": "Creating a transaction through this storefront is withdrawn. ...",
    "reason": "server_side_pricing_absent",
    "withdrawn_on": "2026-09-10",
    "still_available": {
      "read_the_catalogue": "GET /api/storefront/{brandId}/products",
      "agree_a_price": "POST /api/storefront/{brandId}/negotiate",
      "read_a_past_transaction": "GET /api/storefront/{brandId}/transactions/{id}"
    },
    "to_buy": "Ordering is not available from this storefront. Take the product to the merchant's own checkout."
  }
}
```

No idempotency key is defined for this or any other endpoint.

## GET /transactions/{id}

```json
{
  "id": "string",
  "order_reference": "string",
  "status": "paid_txn",
  "items": [ "..." ],
  "total": 242,
  "currency": "USD",
  "fulfillment": {
    "status": "pending_fulfillment",
    "tracking_number": null,
    "tracking_url": null,
    "shipped_at": null,
    "delivered_at": null
  },
  "confirmation_window": { "enabled": false },
  "disputes": [
    {
      "id": "string",
      "reason": "string",
      "status": "open_dispute",
      "raised_by": "buyer",
      "created_at": "string (ISO 8601)",
      "resolution": "string or null"
    }
  ],
  "buyer_platform": "string",
  "created_at": "string (ISO 8601)",
  "updated_at": "string (ISO 8601)"
}
```

`status` is the stored value with its suffix (`created_txn`, `paid_txn`, and so on). `fulfillment.status` is one of `pending_fulfillment`, `confirmed_fulfillment`, `processing_fulfillment`, `shipped_fulfillment`, `delivered_fulfillment`, `cancelled_fulfillment`. `shipped_at` and `delivered_at` are always `null`: they are not tracked. A transaction that does not belong to this storefront returns `404`.

## POST /transactions/{id}/confirm

Moves the transaction to `confirmed_txn`. No body is read.

```json
{ "transaction_id": "string", "status": "confirmed", "confirmed_at": "string (ISO 8601)" }
```

A transition the state machine does not allow returns `400` with `{"error": "Cannot transition from <status> to confirmed_txn"}`.

## POST /transactions/{id}/cancel

Moves the transaction to `cancelled_txn`.

```json
{ "reason": "string (OPTIONAL, default \"buyer_cancelled\")" }
```

```json
{ "transaction_id": "string", "status": "cancelled", "cancelled_at": "string (ISO 8601)" }
```

Cancellation is allowed from `created_txn`, `confirmed_txn` and `paid_txn`. Any refund is issued by the storefront's own payment processor, directly to the buyer, on the storefront's own rails; OSP does not define a refund mechanism. A disallowed transition returns `400`.

## Confirmation Window (Optional)

A storefront MAY give a transaction a confirmation window: an optional, status-only period during which the buyer can confirm early, or raise a dispute, before the window closes on its own due date. STATUS ONLY: no funds move through Cresva at any point, at any status value, in this feature. It is a release-timing state on the transaction record, not fund custody, and it is separate from the transaction's own `status`.

### `confirmation_window` object

| Field | Type | Description |
|-------|------|-------------|
| `enabled` | boolean | Whether this transaction has a confirmation window. |
| `status` | string | `pending_confirmation`, `confirmed` or `disputed`. Present only when `enabled` is `true`. |
| `due_at` | string (ISO 8601) or null | When the window closes to `confirmed` if nobody acts. Present only when `enabled` is `true`. |

A window still `pending_confirmation` at its `due_at` is closed to `confirmed` by the storefront, unless the transaction is `disputed_txn`.

### POST /transactions/{id}/confirmation-window/confirm

Close the window early. Requires the window to be `pending_confirmation`; otherwise `409`.

```json
{
  "transaction_id": "string",
  "confirmation_status": "confirmed",
  "confirmed_at": "string (ISO 8601)",
  "success": true
}
```

### POST /transactions/{id}/confirmation-window/dispute

Raise a dispute during the window. Requires the window to be `pending_confirmation`; otherwise `409`. The transaction moves to `disputed_txn`, the window to `disputed`, and a dispute is recorded with `raised_by: "buyer"` and status `open_dispute`.

#### Request Body

```json
{ "reason": "string (REQUIRED, stored up to 2000 characters)" }
```

#### Response (`201 Created`)

```json
{
  "transaction_id": "string",
  "dispute_id": "string",
  "confirmation_status": "disputed",
  "created_at": "string (ISO 8601)"
}
```

### Dispute States

A dispute's `status`, as returned in `GET /transactions/{id}`, is one of:

| Status | Meaning |
|--------|---------|
| `open_dispute` | Raised, not yet looked at |
| `investigating_dispute` | Being investigated |
| `resolved_buyer` | Resolved in the buyer's favour |
| `resolved_seller` | Resolved in the seller's favour |
| `closed_dispute` | Closed |

`raised_by` is one of `buyer`, `seller` or `system_raised`. A dispute is a RECORD of a disagreement between the buyer and the storefront. Cresva holds no funds at any point, so there is nothing for Cresva to release, freeze, or distribute; any remedy (a refund, a replacement, or no action) is carried out directly by the storefront, on the storefront's own rails.

## Requirements

1. Storefronts that support transactions MUST implement `GET /transactions/{id}`, and MUST return `status` exactly as stored.
2. Orders MUST be priced from the catalogue and the merchant's rules, never from prices in the request. A storefront that cannot do so for `POST /transactions` MUST answer it with `410 Gone` and MUST NOT list the `transact` capability.
3. State transitions MUST follow the table above. A transition the table does not allow MUST be refused.
4. Confirming, cancelling and every confirmation-window operation MUST require a secret key for the storefront.
5. Payment MUST be processed directly between the buyer and the storefront's own payment processor. No OSP-compliant party other than the storefront and its own processor MUST hold, receive, route, or move the funds involved in a transaction. Checkout responses MUST say that payment is not taken (`payment.taken: false`).
6. A transaction MUST NOT be reported paid until the merchant's platform reports the payment.
7. Monetary amounts are JSON numbers in the currency named beside them.
8. The confirmation window is OPTIONAL. Storefronts MAY implement it, MAY omit it entirely, and MUST NOT hold, receive, route, or move funds through it at any status value; it is a release-timing status on the transaction record, not fund custody.
