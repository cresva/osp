/**
 * Thrown when the Cresva API returns a non-2xx HTTP response.
 */
export class CresvaApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;

  constructor(args: {
    status: number;
    code: string;
    message: string;
    details?: unknown;
  }) {
    super(args.message);
    this.name = "CresvaApiError";
    this.status = args.status;
    this.code = args.code;
    this.details = args.details;
    Object.setPrototypeOf(this, CresvaApiError.prototype);
  }
}

/**
 * Thrown when the request fails before getting an HTTP response
 * (DNS failure, connection refused, timeout, abort).
 */
export class CresvaNetworkError extends Error {
  readonly cause: unknown;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = "CresvaNetworkError";
    this.cause = cause;
    Object.setPrototypeOf(this, CresvaNetworkError.prototype);
  }
}

/**
 * Thrown when an SDK method maps to a backend capability that is not yet
 * publicly available. The method exists in types so agent builders can
 * discover the surface area, but it cannot be invoked yet.
 */
export class NotImplementedError extends Error {
  constructor(method: string) {
    super(
      `Method ${method} requires the Management API release. Track at https://developers.cresva.ai/protocol/changelog`,
    );
    this.name = "NotImplementedError";
    Object.setPrototypeOf(this, NotImplementedError.prototype);
  }
}
