#!/usr/bin/env node
// Custody guard: ACP never holds, receives, routes, finances, insures, or
// pays out funds (founder decision, 2026-08-29). This scans the spec, the
// top-level docs, and the examples for language that says or implies
// otherwise.
//
// WHAT COUNTS AS A VIOLATION. Any of the FORBIDDEN terms below, found in any
// SCANNED file, on a line that is not one of the explicit ALLOWED lines.
// There is no fuzzy exemption for "changelog context" or "explaining why it
// was removed" - each surviving mention of a forbidden term is listed here
// by its exact current text, deliberately, the same way
// growthagents/__tests__/no-em-dash-in-copy.test.ts enumerates FILES rather
// than trusting a glob. Adding a new allowed line is a deliberate act that
// should come with re-reading it, not a broadened pattern.
//
// Markdown has no comment syntax worth stripping here (no code-comment
// blocks carry copy the way a .tsx docblock might), so this reads files
// as-is rather than adopting the stripComments step growthagents' guard
// uses for JS/TS.
import { readFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(new URL(".", import.meta.url).pathname, "..");

const SCANNED = [
  "README.md",
  "SECURITY.md",
  "CONTRIBUTING.md",
  "spec/README.md",
  "spec/discovery.md",
  "spec/negotiation.md",
  "spec/products.md",
  "spec/transactions.md",
  "spec/trust.md",
  "examples/discovery.json",
  "examples/agent-client.ts",
  "examples/query.sh",
];

const FORBIDDEN = [
  "escrow",
  "hold funds",
  "holds funds",
  "holding funds",
  "payout",
  "settle funds",
  "settling funds",
  "financing offer",
  "insurance policy",
];

// Every line, in every scanned file, that is allowed to contain a forbidden
// term today - because it is the denial itself, or a changelog line
// explaining what was removed and why, not a claim that ACP still does it.
// Exact text match (trimmed), so an edit to the line drops it from this list
// and the guard fires until the new text is reviewed and re-added here.
const ALLOWED_LINES = new Set([
  '| 2.0 | 2026-02-15 | Superseded | Added negotiation protocol, federated trust system, escrow mechanics, structured agent queries |',
  '| 3.0 | 2026-08-29 | Published draft | Removed escrow mechanics (the `escrow` capability, the `escrowed` transaction state, and the `escrow/release` and `escrow/dispute` endpoints) and the "Extended escrow" trust-tier capability. Cresva does not hold, receive, route, finance, insure, or pay out funds; it facilitates discovery, negotiation, and order handoff, and the buyer pays the storefront directly on the storefront\'s own payment rails. Disputes are now raised directly via `POST /transactions/{id}/dispute` and resolved without any fund release, freeze, or distribution by Cresva. Added an OPTIONAL, status-only confirmation window (`confirmation_window.status`: `pending_confirmation` / `confirmed` / `disputed`, via `POST /transactions/{id}/confirmation-window/confirm` and `.../dispute`) as a release-timing status a storefront may offer, replacing what escrow used to gesture at without any fund custody. Breaking change for any implementer that declared `capabilities.escrow: true` or called the removed escrow endpoints. |',
  "**Payments** are never Cresva's to hold. ACP does not define an escrow or settlement flow, and Cresva never holds, receives, routes, finances, insures, or pays out funds. The buyer pays the storefront directly, through the storefront's own payment processor, on the storefront's own rails. A transaction record may note that a payment happened elsewhere (for example, a payment provider and external reference id), but that is a record, not custody. Anyone processing payment is responsible for the money-transmission licensing it requires in their own jurisdiction; ACP requires none of Cresva, because Cresva is not a party to the payment.",
]);

let violations = [];

for (const rel of SCANNED) {
  const abs = path.join(ROOT, rel);
  let body;
  try {
    body = readFileSync(abs, "utf8");
  } catch {
    continue; // file may not exist in every checkout state; not this guard's job to require it
  }
  const lines = body.split("\n");
  lines.forEach((line, i) => {
    const trimmed = line.trim();
    const lower = trimmed.toLowerCase();
    const hit = FORBIDDEN.find((term) => lower.includes(term));
    if (hit && !ALLOWED_LINES.has(trimmed)) {
      violations.push({ file: rel, n: i + 1, term: hit, line: trimmed.slice(0, 160) });
    }
  });
}

if (violations.length > 0) {
  console.error(`custody guard: ${violations.length} violation(s)\n`);
  for (const v of violations) {
    console.error(`  ${v.file}:${v.n}  [${v.term}]  ${v.line}`);
  }
  console.error(
    "\nACP never holds, receives, routes, finances, insures, or pays out funds. " +
      "Rewrite the line above, or if it is a legitimate denial/changelog statement, " +
      "add its exact text to ALLOWED_LINES in scripts/check-custody-copy.mjs after re-reading it.",
  );
  process.exit(1);
} else {
  console.log(`custody guard: clean (${SCANNED.length} files scanned, 0 violations)`);
}
