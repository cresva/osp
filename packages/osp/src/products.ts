import type { HttpClient } from "./http.js";
import type {
  ListProductsOptions,
  ProductCompareResponse,
  ProductGetResponse,
  ProductListResponse,
  ProductSearchResponse,
  SearchProductsOptions,
} from "./types.js";

export class ProductsResource {
  constructor(private readonly http: HttpClient) {}

  /**
   * GET /api/storefront/{brandId}/products
   */
  async list(
    brandId: string,
    options: ListProductsOptions = {},
  ): Promise<ProductListResponse> {
    return this.http.request<ProductListResponse>(
      `/api/storefront/${encodeURIComponent(brandId)}/products`,
      { query: { page: options.page, limit: options.limit } },
    );
  }

  /**
   * GET /api/storefront/{brandId}/products/{productId}
   */
  async get(
    brandId: string,
    productId: string,
  ): Promise<ProductGetResponse> {
    return this.http.request<ProductGetResponse>(
      `/api/storefront/${encodeURIComponent(brandId)}/products/${encodeURIComponent(productId)}`,
    );
  }

  /**
   * GET /api/storefront/{brandId}/search?q=...
   *
   * The /query path also exists on some deployments but only accepts POST
   * with a structured agent payload; /search is the public GET surface.
   */
  async search(
    brandId: string,
    query: string,
    options: SearchProductsOptions = {},
  ): Promise<ProductSearchResponse> {
    return this.http.request<ProductSearchResponse>(
      `/api/storefront/${encodeURIComponent(brandId)}/search`,
      { query: { q: query, limit: options.limit, category: options.category, price_max: options.price_max } },
    );
  }

  /**
   * GET /api/storefront/{brandId}/compare?ids=a,b,c
   *
   * The live storefront API expects 2–5 product IDs as a comma-separated
   * `ids` query param. (Earlier protocol drafts described a POST body — the
   * SDK uses the GET form because that is what production accepts.)
   */
  async compare(
    brandId: string,
    productIds: string[],
  ): Promise<ProductCompareResponse> {
    if (productIds.length < 2 || productIds.length > 5) {
      throw new Error(
        `compare() requires 2–5 product IDs, received ${productIds.length}`,
      );
    }
    return this.http.request<ProductCompareResponse>(
      `/api/storefront/${encodeURIComponent(brandId)}/compare`,
      { query: { ids: productIds.join(",") } },
    );
  }
}
