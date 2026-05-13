/**
 * Bundle the @agentscript/parser-javascript package into a single IIFE file
 * suitable for deployment as a Salesforce Static Resource.
 *
 * The bundle exposes window.AgentscriptParser.parseAndHighlight()
 * which is consumed by the agentscriptViewer LWC via loadScript.
 *
 * Source code is resolved from the git submodule at vendor/agentscript.
 * See README.md for setup instructions.
 *
 * Usage: node scripts/bundle-parser.mjs
 */

import { build } from "esbuild";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { existsSync } from "fs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "..");

// Resolve the agentscript monorepo from the git submodule
const VENDOR_PATH = resolve(projectRoot, "vendor/agentscript");
const parserSrc = resolve(VENDOR_PATH, "packages/parser-javascript/src");
const typesSrc = resolve(VENDOR_PATH, "packages/types/src");

if (!existsSync(parserSrc)) {
  console.error(
    "ERROR: vendor/agentscript submodule not found or not initialized."
  );
  console.error("");
  console.error("Run the following to initialize it:");
  console.error("  git submodule update --init --recursive");
  console.error("");
  console.error("See README.md for full setup instructions.");
  process.exit(1);
}

async function bundle() {
  const entryPoint = resolve(__dirname, "parser-entry.js");
  const outfile = resolve(
    projectRoot,
    "force-app/main/default/staticresources/agentscriptParser.js"
  );

  console.log("Bundling AgentScript parser...");
  console.log(`  Submodule: ${VENDOR_PATH}`);
  console.log(`  Entry:     ${entryPoint}`);
  console.log(`  Output:    ${outfile}`);
  console.log();

  const result = await build({
    entryPoints: [entryPoint],
    bundle: true,
    format: "iife",
    globalName: "AgentscriptParser",
    platform: "browser",
    target: "es2022",
    minify: true,
    outfile,
    metafile: true,

    // Resolve workspace packages to their TypeScript source in the submodule
    alias: {
      "@agentscript/parser-javascript": resolve(parserSrc, "index.ts"),
      "@agentscript/types": resolve(typesSrc, "index.ts"),
    },

    // Resolve tiny-invariant from our local node_modules
    nodePaths: [resolve(projectRoot, "node_modules")],
  });

  // Report bundle size
  const outputs = result.metafile.outputs;
  for (const [file, meta] of Object.entries(outputs)) {
    const sizeKB = (meta.bytes / 1024).toFixed(1);
    console.log(`  ${file}: ${sizeKB} KB`);
  }

  console.log("\nParser bundle created successfully.");
}

bundle().catch((err) => {
  console.error("Bundle failed:", err);
  process.exit(1);
});
