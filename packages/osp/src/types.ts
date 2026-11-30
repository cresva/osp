/**
 * Types for the Cresva ACP storefront API responses.
 * Shapes derived from live api.cresva.ai responses (April 2026).
 */

// ─── Discovery ────────────────────────────────────────────────────────

export interface DiscoveryDocument {
  osp_version: string;
  /** The same value as osp_version, kept for clients that read the old name. */
  acp_version: string;
  type: string;
  is_storefront: boolean;
  storefront_url: string;
  brand_id: string;
  brand_name: string;
  capabilities: string[];
  supported_currencies: string[];
  /** Present only when supported_currencies is empty, saying why. */
  currencies_note?: string;
  supported_languages: string[];
  rate_limits: {
    public: string;
    authenticated: string;
    anonymous: string;
  };
  documentation: string;
}

// ─── Products ─────────────────────────────────────────────────────────

export interface Price {
  amount: number;
  currency: string;
  formatted: string;
}

export interface ProductImage {
  alt: string;
  url: string;
  width: number;
  height: number;
}

/**
 * Product attributes are intentionally open-ended: the storefront can
 * surface arbitrary keys (`material`, `use_cases`, `features`, etc.).
 */
export interface ProductAttributes {
  [key: string]: string | string[] | number | boolean | null | undefined;
}

export interface ProductCard {
  id: string;
  title: string;
  price: Price;
  availability: "in_stock" | "out_of_stock" | "preorder" | "discontinued" | string;
  rating: number | null;
  summary: string;
  attributes: ProductAttributes;
  comparison_context: string | null;
  purchase_url: string;
  images: ProductImage[];
  /** Only present on /search responses. */
  relevance?: number;
}

export interface ResponseMeta {
  total: number;
  page: number;
  authority_score: number | null;
  response_time_ms: number;
  data_freshness: string;
}

export interface ProductListResponse {
  products: ProductCard[];
  meta: ResponseMeta;
}

export interface ProductGetResponse {
  product: ProductCard;
  review_details: unknown | null;
  content_score: number | null;
}

export interface ProductSearchResponse {
  query: string;
  products: ProductCard[];
  meta: ResponseMeta;
}

export interface ProductCompareResponse {
  products: ProductCard[];
  comparison: {
    products_compared: number;
    highest_rated: { id: string; score: number } | null;
    most_reviewed: { id: string; count: number } | null;
  };
  meta: ResponseMeta;
}

// ─── Trust ────────────────────────────────────────────────────────────

export interface TrustScore {
  brand_id: string;
  brand_name: string | null;
  /** 0 to 100, or null when no score has been calculated. */
  score: number | null;
  tier: "platinum" | "gold" | "silver" | "bronze" | "unrated" | string;
  /** Why the tier is "unrated", when it is. */
  tier_reason?: string | null;
  trend: "improving" | "stable" | "declining" | string;
  badges: string[];
  /**
   * THE SEVEN COMPONENTS. EVERY ONE IS NULLABLE AND THAT IS THE POINT.
   *
   * A component the platform could not measure is returned as `null`, never as
   * a plausible middle number. These were typed as `number` until 0.2.1, so
   * TypeScript told a consumer a value was always present while the API was
   * returning null for any component with no evidence behind it. Measured on
   * Cresva's own storefront on 2026-09-16, three of the seven were null.
   *
   * The defect this nullability exists to prevent is recorded upstream: an
   * earlier scorer wrote 50 for "no data" and 100 for "no transactions,
   * therefore no refunds", which let a brand with nothing at all reach 62.5 and
   * a silver tier.
   *
   * READ `measured_components` BEFORE TRUSTING A COMPONENT VALUE.
   */
  components: {
    data_accuracy: number | null;
    fulfillment_speed: number | null;
    return_rate: number | null;
    negotiation_fairness: number | null;
    response_reliability: number | null;
    dispute_record: number | null;
    customer_satisfaction: number | null;
  };
  /** Which of the seven were actually measured. */
  measured_components?: {
    data_accuracy: boolean;
    fulfillment_speed: boolean;
    return_rate: boolean;
    negotiation_fairness: boolean;
    response_reliability: boolean;
    dispute_record: boolean;
    customer_satisfaction: boolean;
  };
  /**
   * The fraction of total component weight that was measured, 0 to 1.
   *
   * Below 0.5 no tier is published at all: `tier` reads `unrated` and
   * `provisional` is true. A tier is a claim made to a third party.
   */
  /** Components for a capability the merchant switched off: not scored. */
  not_applicable_components?: string[];
  measured_weight?: number;
  /** The mean of the measured components before weighting. */
  unweighted_score?: number;
  /** True when the score does not yet rest on observed behaviour. */
  provisional?: boolean;
  /** Why, in a sentence, when `provisional` is true. */
  provisional_reason?: string | null;
  /**
   * True when this brand's data is synthetic.
   *
   * Check it before quoting any number from a storefront. A seeded brand
   * answers every query and means nothing about a real merchant.
   */
  seeded?: boolean;
  verified_transactions: number;
  member_since: string | null;
  calculated_at: string | null;
  rule_version?: string | number;
  certification: string | null;
}

// ─── Negotiation ──────────────────────────────────────────────────────

export type NegotiationAction =
  | "initiate"
  | "counter"
  | "accept"
  | "reject"
  | "withdraw"
  | "inquire";

export interface NegotiationOfferProduct {
  product_id: string;
  quantity: number;
  /** The listed unit price the offer is measured against. Required by the storefront. */
  original_unit_price: number;
  proposed_unit_price?: number;
}

export interface NegotiationOffer {
  products: NegotiationOfferProduct[];
  /** The total the agent proposes for every line. Required, positive. */
  total_proposed: number;
  currency: string;
  conditions?: Array<{ type: string; description: string }>;
  message?: string;
  expires_in_minutes?: number;
}

export interface NegotiationRequest {
  action: NegotiationAction;
  agent: {
    session_id: string;
    /** Required by the storefront; negotiate() sends "cresva-osp-sdk" when omitted. */
    platform?: string;
  };
  /** Required by the storefront; negotiate() sends the negotiation protocol version "1.0" when omitted. */
  protocol_version?: string;
  /** Required by the storefront; negotiate() generates one when omitted. */
  request_id?: string;
  /** Required by the storefront; negotiate() sends the current time when omitted. */
  timestamp?: string;
  negotiation_id?: string;
  offer?: NegotiationOffer;
  inquiry?: { product_id: string; question: string; context?: Record<string, unknown> };
}

export interface NegotiationResponse {
  protocol_version: string;
  request_id: string;
  negotiation_id: string;
  status: "counter_offer" | "accepted" | "rejected" | "withdrawn" | "expired" | "inquiry_response" | string;
  state: {
    round: number;
    max_rounds: number;
    started_at: string;
    expires_at: string;
  };
  rejection?: { reason: string; message: string };
  offer?: NegotiationOffer & { final_price?: number };
  history: unknown[];
  meta: {
    brand: string;
    authority_score: number | null;
    response_time_ms: number;
  };
}

// ─── Method options ───────────────────────────────────────────────────

export interface ListProductsOptions {
  /** Page number, 1-indexed. Defaults to 1. */
  page?: number;
  /** Page size, capped at 50 by the server. Defaults to 20. */
  limit?: number;
}

export interface SearchProductsOptions {
  /** 1 to 30; the storefront uses 10 when absent. */
  limit?: number;
  category?: string;
  /** Only products at or below this price. */
  price_max?: number;
}
