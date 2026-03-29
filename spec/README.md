# ACP Protocol Specification

**Version**: 2.0
**Status**: Candidate Recommendation
**Last Updated**: 2026-03-29

## Overview

This directory contains the full Agent Commerce Protocol (ACP) specification. ACP defines a structured interface for commerce between AI agents and storefronts, covering discovery, product search, negotiation, transactions, and trust.

## Version History

| Version | Date | Status | Changes |
|---------|------|--------|---------|
| 1.0 | 2025-09-01 | Superseded | Initial specification: discovery, products, transactions |
| 2.0 | 2026-02-15 | Candidate Recommendation | Added negotiation protocol, federated trust system, escrow mechanics, structured agent queries |

## Specification Status

ACP v2.0 is a **Candidate Recommendation**. The specification is stable and suitable for implementation. Breaking changes are not expected but remain possible based on implementer feedback before the specification advances to Standard.

Status definitions:

- **Draft** - Early stage, significant changes expected
- **Candidate Recommendation** - Stable, suitable for implementation, minor changes possible
- **Standard** - Finalized, breaking changes require a new major version

## Specification Documents

| Document | Description |
|----------|-------------|
| [Discovery](./discovery.md) | Storefront discovery via `/.well-known/acp.json` |
| [Products](./products.md) | Product listing, search, and structured agent queries |
| [Negotiation](./negotiation.md) | Price negotiation, offers, bundles, and price holds |
| [Transactions](./transactions.md) | Transaction lifecycle, escrow, and dispute resolution |
| [Trust](./trust.md) | Federated trust scoring, tiers, and feedback |

## How to Read the Spec

Each specification document follows a consistent structure:

1. **Overview** - What the component does and why it exists
2. **Endpoints** - HTTP methods, paths, and descriptions
3. **Schemas** - JSON object definitions with field types and requirements
4. **State Machines** - For stateful components (negotiation, transactions)
5. **Examples** - Request/response pairs for each endpoint
6. **Requirements** - MUST/SHOULD/MAY statements per RFC 2119

## Conventions

The key words "MUST", "MUST NOT", "REQUIRED", "SHALL", "SHALL NOT", "SHOULD", "SHOULD NOT", "RECOMMENDED", "MAY", and "OPTIONAL" in these documents are to be interpreted as described in [RFC 2119](https://www.ietf.org/rfc/rfc2119.txt).

All request and response bodies use JSON (`application/json`). All timestamps use ISO 8601 format in UTC. All monetary values are represented as strings with two decimal places (e.g., `"49.99"`).

## Implementer Notes

- The discovery document (`/.well-known/acp.json`) is the entry point for all ACP interactions
- Storefronts are not required to implement all endpoints; the discovery document declares supported capabilities
- All endpoints that modify state MUST be idempotent when called with the same idempotency key
- Rate limits are declared in the discovery document and enforced per-agent

## Reference Implementations

- Working examples are available in the [`/examples`](../examples) directory
- Full API documentation is available at [developers.cresva.ai](https://developers.cresva.ai)
