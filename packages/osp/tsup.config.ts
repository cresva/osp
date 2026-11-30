import { defineConfig } from "tsup";
import { readFileSync } from "node:fs";

/**
 * `__SDK_VERSION__` IS DEFINED FROM package.json AT BUILD TIME.
 *
 * `SDK_VERSION` in src/client.ts used to be a hand-maintained literal, and it
 * read "0.1.0" while the package was 0.2.0. Every request the client made
 * carried a User-Agent naming a version that had not been current for two
 * releases, and nobody noticed because a User-Agent is only ever read in
 * somebody else's logs.
 *
 * Reading package.json here means the two cannot disagree: whatever version is
 * published is the version the client reports.
 */
const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  dts: true,
  sourcemap: true,
  clean: true,
  minify: false,
  target: "node18",
  outDir: "dist",
  splitting: false,
  treeshake: true,
  define: {
    __SDK_VERSION__: JSON.stringify(pkg.version),
  },
});
