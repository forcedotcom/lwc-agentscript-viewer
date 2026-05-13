/**
 * Smoke test for the bundled parser static resource.
 * Verifies that parseAndHighlight is accessible and produces correct captures.
 *
 * Usage: node scripts/test-bundle.mjs
 */

import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "..");
const bundlePath = resolve(
  projectRoot,
  "force-app/main/default/staticresources/agentscriptParser.js"
);

// Since the bundle is IIFE format (assigns to globalName), we need to
// evaluate it in a context where `self` or `window` exists (as esbuild
// uses `var AgentscriptParser = ...` at the top level for IIFE).
// In Node, we can import it as a data URL after wrapping, or use vm.
import { createContext, Script } from "vm";

const bundleCode = readFileSync(bundlePath, "utf8");

// Create a minimal browser-like context
const sandbox = { self: {}, window: {}, globalThis: {} };
const context = createContext(sandbox);

// Run the bundle in the sandbox
const script = new Script(bundleCode);
script.runInContext(context);

// The IIFE assigns to `var AgentscriptParser` — in vm context, top-level vars
// are on the sandbox itself
const parser = sandbox.AgentscriptParser;

if (!parser || typeof parser.parseAndHighlight !== "function") {
  console.error("FAIL: parseAndHighlight not found on AgentscriptParser");
  console.error("Available keys:", Object.keys(sandbox));
  process.exit(1);
}

// Test 1: Basic agent file content
const testContent = `system:
    instructions: "You are an AI Agent."
    messages:
        welcome: "Hi there!"

config:
    developer_name: "Test_Agent"
    agent_label: "Test Agent"

variables:
    EndUserId: linked string
        source: @MessagingSession.MessagingEndUserId
    VerifiedCustomerId: mutable string

start_agent topic_selector:
    label: "Topic Selector"
    reasoning:
        instructions: ->
            | Select the best matching tool.
        actions:
            go_to_escalation: @utils.transition to @subagent.escalation
`;

const captures = parser.parseAndHighlight(testContent);

console.log(`Captures produced: ${captures.length}`);

// Assertions
function assert(condition, message) {
  if (!condition) {
    console.error(`FAIL: ${message}`);
    process.exit(1);
  }
}

assert(captures.length > 0, "Should produce captures");
assert(
  captures.some((c) => c.name === "keyword.block"),
  'Should have keyword.block capture (for "system", "config", etc.)'
);
assert(
  captures.some((c) => c.name === "string"),
  "Should have string capture"
);
assert(
  captures.some((c) => c.name === "comment" || c.name === "key"),
  "Should have key or comment capture"
);
assert(
  captures.some((c) => c.name === "decorator" || c.name === "module"),
  "Should have decorator/module capture (for @ references)"
);
assert(
  captures.some(
    (c) => c.name === "keyword.modifier" || c.name === "keyword.block.name"
  ),
  "Should have keyword.modifier or keyword.block.name"
);

// Verify capture shape
const first = captures[0];
assert(typeof first.name === "string", "Capture should have name");
assert(typeof first.startRow === "number", "Capture should have startRow");
assert(typeof first.startCol === "number", "Capture should have startCol");
assert(typeof first.endRow === "number", "Capture should have endRow");
assert(typeof first.endCol === "number", "Capture should have endCol");

// Print summary of unique capture names
const uniqueNames = [...new Set(captures.map((c) => c.name))].sort();
console.log(`\nUnique capture names (${uniqueNames.length}):`);
uniqueNames.forEach((name) => {
  const count = captures.filter((c) => c.name === name).length;
  console.log(`  ${name}: ${count}`);
});

console.log("\nPASS: All assertions passed");
