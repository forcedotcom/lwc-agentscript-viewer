/**
 * Entry point for the parser bundle.
 * Re-exports only what the LWC needs from @agentscript/parser-javascript.
 * This enables tree-shaking of unused exports (CSTNode, Parser, TokenKind, etc.).
 */

export { parseAndHighlight } from "@agentscript/parser-javascript";
