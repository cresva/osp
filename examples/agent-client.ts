// OSP Agent Client - Minimal TypeScript Example
// Discovers a storefront, searches products, and completes a transaction.

const BASE_URL = "https://example.com";
const API_KEY = "YOUR_API_KEY";

const headers = {
  Authorization: `Bearer ${API_KEY}`,
  "Content-Type": "application/json",
};

interface Product {
  id: string;
  name: string;
  price: { amount: string; currency: string };
  availability: { in_stock: boolean };
}

// Step 1: Discover the storefront
async function discover(domain: string) {
  const res = await fetch(`${domain}/.well-known/osp.json`);
  return res.json();
}

// Step 2: Search for products
async function search(baseUrl: string, query: string, maxPrice?: string) {
  const params = new URLSearchParams({ q: query, limit: "5" });
  if (maxPrice) params.set("max_price", maxPrice);
  const res = await fetch(`${baseUrl}/api/storefront/search?${params}`, { headers });
  return res.json();
}

// Step 3: Get pricing for a product
async function getPricing(baseUrl: string, productId: string) {
  const res = await fetch(`${baseUrl}/api/storefront/pricing`, {
    method: "POST",
    headers,
    body: JSON.stringify({ product_id: productId, quantity: 1 }),
  });
  return res.json();
}

// Step 4: Create a transaction
async function createTransaction(baseUrl: string, product: Product) {
  const res = await fetch(`${baseUrl}/api/storefront/transactions`, {
    method: "POST",
    headers: { ...headers, "Idempotency-Key": `idem_${Date.now()}` },
    body: JSON.stringify({
      items: [
        {
          product_id: product.id,
          quantity: 1,
          price: product.price.amount,
          currency: product.price.currency,
        },
      ],
      shipping: {
        method: "standard",
        address: {
          line1: "123 Main St",
          city: "San Francisco",
          state: "CA",
          postal_code: "94102",
          country: "US",
        },
      },
      payment: { method: "card", token: "pm_card_token_123" },
      idempotency_key: `idem_${Date.now()}`,
    }),
  });
  return res.json();
}

// Run the agent flow
async function main() {
  const config = await discover(BASE_URL);
  // Reads the canonical key and falls back to the deprecated alias, which is
  // exactly what the spec asks agents to do: a storefront that published
  // before the rename may still be emitting only `acp_version`.
  console.log(
    `Connected to ${config.storefront.name} (OSP ${config.osp_version ?? config.acp_version})`,
  );

  const results = await search(BASE_URL, "sustainable sneakers", "150.00");
  const products: Product[] = results.results.map((r: { product: Product }) => r.product);
  console.log(`Found ${products.length} products`);

  const top = products[0];
  if (!top) return console.log("No products found");

  const pricing = await getPricing(BASE_URL, top.id);
  console.log(`${top.name}: $${pricing.pricing.agent_price} (list $${pricing.pricing.list_price})`);

  const txn = await createTransaction(BASE_URL, top);
  console.log(`Transaction ${txn.transaction_id} created - status: ${txn.status}`);
}

main();
