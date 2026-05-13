/**
 * Maps AgentScript highlight capture names to CSS class names.
 *
 * This mapping is derived from two sources in the agentscript monorepo:
 *   - packages/language/src/semantic-tokens.ts (CAPTURE_MAP)
 *   - packages/monaco/src/theme.ts (darkThemeColors / lightThemeColors)
 *
 * The CAPTURE_MAP maps each capture name to a semantic token type + modifiers.
 * The theme maps each token type + modifier combination to a color. This module
 * collapses both into a direct capture-name-to-CSS-class mapping.
 *
 * If a capture name is not found, we try the base name (e.g. "keyword.foo" -> "keyword").
 * If still not found, we fall back to "token-default".
 */

/**
 * Direct mapping from highlight capture names to CSS class names.
 *
 * Derived from CAPTURE_MAP (semantic-tokens.ts) -> ThemeColors (theme.ts):
 *   capture name -> token type + modifiers -> theme color key -> CSS class
 *
 * CSS classes correspond to rules in agentscriptViewer.css.
 */
const CAPTURE_TO_CLASS = {
  // ── Core token types ──────────────────────────────────────────
  comment: "token-comment", // #6a9955 dark / #6B7783 light, italic
  keyword: "token-keyword", // #c586c0 dark / #A626A4 light, bold
  number: "token-number", // #b5cea8 dark / #7A3E00 light
  string: "token-string", // #ce9178 dark / #a31415 light
  operator: "token-operator", // #d4d4d4 dark / #586069 light
  variable: "token-variable", // #9cdcfe dark / #24292F light
  property: "token-property", // #d4d4d4 dark / #111dff light
  type: "token-type", // #4ec9b0 dark / #0A6577 light
  function: "token-function", // #dcdcaa dark / #B45309 light, bold
  namespace: "token-namespace", // #4ec9b0 dark / #a31415 light
  decorator: "token-decorator", // #e06c75 dark / #a31415 light

  // ── Compound captures (keyword + modifier) ────────────────────
  "keyword.modifier": "token-keyword-modification", // #d7ba7d dark / #A626A4 light, bold italic
  "keyword.block": "token-keyword-block", // #569cd6 dark / #0550AE light, bold
  "keyword.block.name": "token-keyword-blockname", // #d7ba7d dark / #A626A4 light

  // ── Remapped captures ─────────────────────────────────────────
  "constant.builtin": "token-keyword", // True/False/None -> keyword
  "string.escape": "token-string", // escape sequences -> string
  module: "token-namespace", // @identifier names -> namespace
  key: "token-property", // mapping keys -> property

  // ── Punctuation (all map to operator color) ───────────────────
  punctuation: "token-operator",
  "punctuation.delimiter": "token-operator", // : . ,
  "punctuation.bracket": "token-operator", // [ ] { }
  "punctuation.special": "token-operator", // | -> -

  // ── Template expression delimiters ({! }) ─────────────────────
  "punctuation.template": "token-keyword-modification"
};

/**
 * Resolve a highlight capture name to a CSS class.
 *
 * @param {string} captureName - The capture name from parseAndHighlight()
 *   (e.g. "keyword.block", "string", "punctuation.delimiter")
 * @returns {string} A CSS class name (e.g. "token-keyword-block")
 */
export function getTokenClass(captureName) {
  // Exact match
  if (CAPTURE_TO_CLASS[captureName]) {
    return CAPTURE_TO_CLASS[captureName];
  }

  // Fallback: try the base name (e.g. "keyword.foo" -> "keyword")
  const baseName = captureName.split(".")[0];
  if (CAPTURE_TO_CLASS[baseName]) {
    return CAPTURE_TO_CLASS[baseName];
  }

  // Unknown capture: default styling
  return "token-default";
}

/**
 * All CSS class names that getTokenClass may return.
 * Useful for testing that every class has a corresponding CSS rule.
 */
export const ALL_TOKEN_CLASSES = [
  ...new Set(Object.values(CAPTURE_TO_CLASS)),
  "token-default"
];
