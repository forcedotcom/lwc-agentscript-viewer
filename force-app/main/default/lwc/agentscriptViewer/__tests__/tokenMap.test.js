import { getTokenClass, ALL_TOKEN_CLASSES } from "../tokenMap";

/**
 * Every capture name the highlighter can produce, derived from
 * packages/parser-javascript/src/highlighter.ts and
 * packages/language/src/semantic-tokens.ts (CAPTURE_MAP keys).
 */
const KNOWN_CAPTURE_NAMES = [
  // Core types
  "comment",
  "keyword",
  "number",
  "string",
  "operator",
  "variable",
  "property",
  "type",
  "function",
  "namespace",
  "decorator",

  // Compound captures
  "keyword.modifier",
  "keyword.block",
  "keyword.block.name",
  "constant.builtin",
  "string.escape",
  "module",
  "key",

  // Punctuation
  "punctuation",
  "punctuation.delimiter",
  "punctuation.bracket",
  "punctuation.special",
  "punctuation.template"
];

describe("getTokenClass", () => {
  it("maps every known capture name to a CSS class", () => {
    for (const name of KNOWN_CAPTURE_NAMES) {
      const result = getTokenClass(name);
      expect(result).toBeDefined();
      expect(result).not.toBe("token-default");
      expect(result).toMatch(/^token-/);
    }
  });

  it("returns a string starting with 'token-' for all known captures", () => {
    for (const name of KNOWN_CAPTURE_NAMES) {
      expect(getTokenClass(name)).toMatch(/^token-/);
    }
  });

  it("falls back to base name for unknown compound captures", () => {
    // "keyword.foo" should resolve via base "keyword"
    expect(getTokenClass("keyword.unknown")).toBe(getTokenClass("keyword"));
    expect(getTokenClass("string.something")).toBe(getTokenClass("string"));
    expect(getTokenClass("operator.math")).toBe(getTokenClass("operator"));
  });

  it("returns token-default for completely unknown captures", () => {
    expect(getTokenClass("totally.unknown.thing")).toBe("token-default");
    expect(getTokenClass("xyz")).toBe("token-default");
    expect(getTokenClass("")).toBe("token-default");
  });

  // Verify specific mappings that are critical for correct highlighting
  describe("specific capture-to-class mappings", () => {
    it("maps section headers (keyword.block) distinctly from keywords", () => {
      expect(getTokenClass("keyword.block")).not.toBe(getTokenClass("keyword"));
    });

    it("maps keyword.modifier distinctly from keyword", () => {
      expect(getTokenClass("keyword.modifier")).not.toBe(
        getTokenClass("keyword")
      );
    });

    it("maps block names distinctly from block keywords", () => {
      expect(getTokenClass("keyword.block.name")).not.toBe(
        getTokenClass("keyword.block")
      );
    });

    it("maps module to namespace", () => {
      expect(getTokenClass("module")).toBe(getTokenClass("namespace"));
    });

    it("maps key to property", () => {
      expect(getTokenClass("key")).toBe(getTokenClass("property"));
    });

    it("maps constant.builtin to keyword", () => {
      expect(getTokenClass("constant.builtin")).toBe(getTokenClass("keyword"));
    });

    it("maps all punctuation variants to operator", () => {
      const operatorClass = getTokenClass("operator");
      expect(getTokenClass("punctuation")).toBe(operatorClass);
      expect(getTokenClass("punctuation.delimiter")).toBe(operatorClass);
      expect(getTokenClass("punctuation.bracket")).toBe(operatorClass);
      expect(getTokenClass("punctuation.special")).toBe(operatorClass);
    });

    it("maps punctuation.template to keyword-modification", () => {
      expect(getTokenClass("punctuation.template")).toBe(
        getTokenClass("keyword.modifier")
      );
    });

    it("maps decorator for @ prefix", () => {
      expect(getTokenClass("decorator")).toBe("token-decorator");
    });
  });
});

describe("ALL_TOKEN_CLASSES", () => {
  it("includes token-default", () => {
    expect(ALL_TOKEN_CLASSES).toContain("token-default");
  });

  it("contains no duplicates", () => {
    const unique = [...new Set(ALL_TOKEN_CLASSES)];
    expect(unique.length).toBe(ALL_TOKEN_CLASSES.length);
  });

  it("every class starts with 'token-'", () => {
    for (const cls of ALL_TOKEN_CLASSES) {
      expect(cls).toMatch(/^token-/);
    }
  });
});
