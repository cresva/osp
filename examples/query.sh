#!/usr/bin/env bash
# OSP Protocol - Common Operations
# Usage: Replace BASE_URL and API_KEY with your values.

BASE_URL="https://example.com"
API_KEY="YOUR_API_KEY"

# -------------------------------------------------------------------
# 1. Discover a storefront
# -------------------------------------------------------------------
echo "==> Discovering storefront..."
curl -s "${BASE_URL}/.well-known/osp.json" | jq .

# -------------------------------------------------------------------
# 2. Search products
# -------------------------------------------------------------------
echo "==> Searching for sustainable sneakers..."
curl -s "${BASE_URL}/api/storefront/search?q=sustainable+sneakers&max_price=200&limit=5" \
  -H "Authorization: Bearer ${API_KEY}" | jq .

# -------------------------------------------------------------------
# 3. Structured agent query with intent
# -------------------------------------------------------------------
echo "==> Querying with purchase intent..."
curl -s -X POST "${BASE_URL}/api/storefront/query" \
  -H "Authorization: Bearer ${API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "intent": "purchase",
    "query": "white running shoes under $150, sustainable materials",
    "budget": {
      "max": "150.00",
      "currency": "USD"
    },
    "preferences": {
      "sustainability": true,
      "use_case": "marathon running"
    },
    "limit": 5
  }' | jq .

# -------------------------------------------------------------------
# 4. Get dynamic pricing
# -------------------------------------------------------------------
echo "==> Getting pricing for prod_abc123..."
curl -s -X POST "${BASE_URL}/api/storefront/pricing" \
  -H "Authorization: Bearer ${API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "product_id": "prod_abc123",
    "quantity": 1,
    "context": {
      "agent_trust_score": 0.87,
      "intent": "purchase"
    }
  }' | jq .

# -------------------------------------------------------------------
# 5. Create a transaction
# -------------------------------------------------------------------
echo "==> Creating transaction..."
curl -s -X POST "${BASE_URL}/api/storefront/transactions" \
  -H "Authorization: Bearer ${API_KEY}" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: idem_$(date +%s)" \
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
  }' | jq .
