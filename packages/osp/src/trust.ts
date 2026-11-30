import type { HttpClient } from "./http.js";
import type { TrustScore } from "./types.js";

export class TrustResource {
  constructor(private readonly http: HttpClient) {}

  /**
   * GET /api/storefront/{brandId}/trust
   */
  async get(brandId: string): Promise<TrustScore> {
    return this.http.request<TrustScore>(
      `/api/storefront/${encodeURIComponent(brandId)}/trust`,
    );
  }
}
