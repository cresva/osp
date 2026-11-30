import { NotImplementedError } from "./errors.js";
import { HttpClient } from "./http.js";
import { ProductsResource } from "./products.js";
import { TrustResource } from "./trust.js";
import type {
  DiscoveryDocument,
  NegotiationRequest,
  NegotiationResponse,
} from "./types.js";


/** The negotiation protocol version the storefront speaks (its own NEGOTIATION_PROTOCOL_VERSION). */
export const NEGOTIATION_PROTOCOL_VERSION = "1.0";
/** agent.platform when the caller names none. */
export const DEFAULT_AGENT_PLATFORM = "cresva-osp-sdk";

function newRequestId(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  return c?.randomUUID ? c.randomUUID() : `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export interface CresvaClientOptions {
  /**
   * A storefront API key.
   *
   * RATE LIMITS, from `STOREFRONT_TIERS` in
   * growthagents/lib/agent-commerce/storefront-rate-limits.ts, which is the
   * single place they are defined and the only place they are enforced:
   *
   *   no key            10 requests per minute, per IP
   *   `pk_live_` public 60 requests per minute
   *   `sk_live_` secret 300 requests per minute
   *
   * There is also a ceiling of 10,000 per minute across every caller reaching
   * one brand. There is NO daily or monthly limit of any kind.
   *
   * These numbers were wrong here until 0.2.1. This file said "1000/min" for a
   * key and "100/min per IP" without one, and neither figure has ever existed.
   * A developer reading them in their editor would pace at ten times their real
   * ceiling on a public key and take 429s they could not explain. Every
   * response carries `X-RateLimit-Limit` with the real enforced number, so that
   * header is the authority rather than this comment.
   */
  apiKey?: string;
  /**
   * Override the storefront base URL. Defaults to https://cresva.ai.
   *
   * IT DEFAULTED TO https://api.cresva.ai UNTIL 0.2.1, AND THAT HOST DOES NOT
   * SERVE THE STOREFRONT. Measured against production on 2026-09-16: that
   * origin answers `/.well-known/*` and the `/v1` platform API, and returns 404
   * for every `/api/storefront/*` path. So `new CresvaClient()` with no options
   * could call `discover()` and nothing else; products, search, compare and
   * trust all failed with a 404 whose body reads "This host serves the Cresva
   * API."
   */
  baseUrl?: string;
  /**
   * Per-request timeout in milliseconds. Defaults to 10000 (10s).
   */
  timeoutMs?: number;
}

const DEFAULT_BASE_URL = "https://cresva.ai";
const DEFAULT_TIMEOUT_MS = 10_000;

/**
 * THE PUBLISHED VERSION, INJECTED AT BUILD TIME FROM package.json.
 *
 * It was a hand-maintained literal and it was `"0.1.0"` while the package was
 * 0.2.0, so every request this client has ever made carried a User-Agent
 * naming a version that had not been current for two releases. Nobody notices a
 * wrong User-Agent, which is exactly why it went two releases: it is only ever
 * read in somebody else's logs.
 *
 * `tsup.config.ts` defines `__SDK_VERSION__` from package.json, so the constant
 * cannot disagree with the version being published. The fallback is for a
 * consumer who compiles the source directly rather than using dist.
 */
declare const __SDK_VERSION__: string | undefined;
const SDK_VERSION =
  typeof __SDK_VERSION__ === "string" ? __SDK_VERSION__ : "0.0.0-dev";

/**
 * Top-level entry point for the Cresva ACP storefront SDK.
 *
 * @example
 * ```ts
 * const client = new CresvaClient();
 * const acp = await client.discover("demo_acp_store_v1");
 * const { products } = await client.products.list("demo_acp_store_v1");
 * ```
 */
export class CresvaClient {
  /** Product discovery, listing, search, and comparison. */
  readonly products: ProductsResource;
  /** Storefront trust score and component breakdown. */
  readonly trust: TrustResource;

  /** Reserved for future Management API surfaces. */
  readonly transactions: TransactionsResource;
  /** Reserved for future Management API surfaces. */
  readonly feedback: FeedbackResource;

  private readonly http: HttpClient;

  constructor(options: CresvaClientOptions = {}) {
    this.http = new HttpClient({
      baseUrl: options.baseUrl ?? DEFAULT_BASE_URL,
      apiKey: options.apiKey,
      timeoutMs: options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
      userAgent: `cresva-sdk-js/${SDK_VERSION}`,
    });

    this.products = new ProductsResource(this.http);
    this.trust = new TrustResource(this.http);
    this.transactions = new TransactionsResource();
    this.feedback = new FeedbackResource();
  }

  /**
   * GET /.well-known/osp.json?brand={brandId}
   *
   * Returns the storefront discovery document: the OSP spec version it
   * implements, its capabilities, supported currencies and rate limits.
   *
   * THE PATH MOVED TO osp.json AND acp.json STILL ANSWERS. The rename landed
   * 2026-09-14 and the old path is not a redirect: it re-exports the same
   * handler and serves a byte-identical body, deliberately and with no sunset
   * date, because a `.well-known` URI is fetched by path and never by following
   * a link, so nothing can be updated to point at the new one.
   */
  async discover(brandId: string): Promise<DiscoveryDocument> {
    return this.http.request<DiscoveryDocument>("/.well-known/osp.json", {
      query: { brand: brandId },
    });
  }

  /**
   * POST /api/storefront/{brandId}/negotiate
   *
   * Agent-to-agent negotiation. Requires a stable `agent.session_id` on
   * every call so the storefront can correlate counter-offers. Initiating
   * a negotiation requires `offer.products` (or `offer.product_id`).
   */
  async negotiate(
    brandId: string,
    payload: NegotiationRequest,
  ): Promise<NegotiationResponse> {
    // The storefront requires these four on every call (0.2.1 typed them as
    // optional and sent none, so every negotiation was refused). A caller's
    // own value always wins.
    const body: NegotiationRequest = {
      ...payload,
      protocol_version: payload.protocol_version ?? NEGOTIATION_PROTOCOL_VERSION,
      request_id: payload.request_id ?? newRequestId(),
      timestamp: payload.timestamp ?? new Date().toISOString(),
      agent: { ...payload.agent, platform: payload.agent.platform ?? DEFAULT_AGENT_PLATFORM },
    };
    return this.http.request<NegotiationResponse>(
      `/api/storefront/${encodeURIComponent(brandId)}/negotiate`,
      { method: "POST", body },
    );
  }
}

/**
 * Transaction primitives — orders, payment intents, fulfillment status.
 * Surfaces the shape that will land with the Management API; calls
 * currently throw {@link NotImplementedError}.
 */
export class TransactionsResource {
  create(_brandId: string, _payload: unknown): Promise<never> {
    throw new NotImplementedError("transactions.create");
  }
  get(_brandId: string, _transactionId: string): Promise<never> {
    throw new NotImplementedError("transactions.get");
  }
  list(_brandId: string): Promise<never> {
    throw new NotImplementedError("transactions.list");
  }
  cancel(_brandId: string, _transactionId: string): Promise<never> {
    throw new NotImplementedError("transactions.cancel");
  }
  confirm(_brandId: string, _transactionId: string): Promise<never> {
    throw new NotImplementedError("transactions.confirm");
  }
}

/*
 * REMOVED 2026-08-18: EscrowResource, documented as "reserve funds during
 * multi-step agent transactions".
 *
 * Cresva holds no funds. There is no payment or trust licence, no banking
 * partner and no settlement flow, so nothing in this product could have
 * reserved anything. Every method on it threw NotImplementedError, which means
 * the class existed only to advertise a capability we do not have and are not
 * licensed to have, in a published SDK, to an audience of integrators.
 *
 * What the protocol does is a structured transact envelope: the transaction
 * record carries state, and the merchant's own payment processor moves the
 * money. Nothing replaced this class, because there is nothing to replace it
 * with.
 */

/**
 * Post-transaction feedback — submit and read agent reviews.
 * Calls throw {@link NotImplementedError} until the Management API ships.
 */
export class FeedbackResource {
  submit(_brandId: string, _payload: unknown): Promise<never> {
    throw new NotImplementedError("feedback.submit");
  }
  list(_brandId: string): Promise<never> {
    throw new NotImplementedError("feedback.list");
  }
}
