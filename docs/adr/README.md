# Architecture Decision Records

ADRs document the **why** behind significant architectural choices in the OSP
protocol and Cresva's reference implementations. Each ADR follows the
[Michael Nygard format](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions)
with `Status`, `Context`, `Decision`, and `Consequences` sections.

New ADRs are added with sequential numbers and a 2–3 word kebab-case slug,
e.g. `0004-some-decision.md`. Once accepted, ADRs are immutable — superseding
decisions are recorded as new ADRs that reference the prior one.

## Index

- [0001 — Canonical public host](0001-canonical-public-host.md)
- [0002 — Storefront CSRF bypass](0002-storefront-csrf-bypass.md)
- [0003 — Cert verifier lookup-only](0003-cert-verifier-lookup-only.md)
