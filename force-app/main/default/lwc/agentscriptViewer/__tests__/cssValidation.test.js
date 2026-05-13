import { readFileSync } from "fs";
import { resolve } from "path";
import { ALL_TOKEN_CLASSES } from "../tokenMap";

/**
 * Validates that every CSS class returned by getTokenClass()
 * has a corresponding rule in agentscriptViewer.css.
 *
 * This catches cases where a new token class is added to tokenMap.js
 * but the CSS rule is forgotten.
 */

const cssPath = resolve(__dirname, "..", "agentscriptViewer.css");
const cssContent = readFileSync(cssPath, "utf8");

describe("CSS validation", () => {
  it("has a CSS rule for every token class in ALL_TOKEN_CLASSES", () => {
    const missingClasses = [];
    for (const cls of ALL_TOKEN_CLASSES) {
      // Look for .token-keyword { or .token-keyword, etc.
      const pattern = new RegExp(`\\.${cls}\\s*[{,]`);
      if (!pattern.test(cssContent)) {
        missingClasses.push(cls);
      }
    }
    expect(missingClasses).toEqual([]);
  });

  it("defines light theme custom properties in .viewer", () => {
    expect(cssContent).toContain("--asv-keyword:");
    expect(cssContent).toContain("--asv-string:");
    expect(cssContent).toContain("--asv-comment:");
    expect(cssContent).toContain("--asv-bg:");
    expect(cssContent).toContain("--asv-fg:");
  });

  it("defines dark theme custom properties in .dark-theme", () => {
    // Extract the .dark-theme block
    const darkMatch = cssContent.match(/\.dark-theme\s*\{([^}]+)\}/);
    expect(darkMatch).not.toBeNull();
    const darkBlock = darkMatch[1];
    expect(darkBlock).toContain("--asv-keyword:");
    expect(darkBlock).toContain("--asv-string:");
    expect(darkBlock).toContain("--asv-comment:");
    expect(darkBlock).toContain("--asv-bg:");
  });

  it("uses var(--asv-*) in all token classes (not hardcoded colors)", () => {
    // Extract each token class rule and collect any that use hardcoded colors
    const hardcodedClasses = [];
    for (const cls of ALL_TOKEN_CLASSES) {
      const ruleMatch = cssContent.match(
        new RegExp(`\\.${cls}\\s*\\{([^}]+)\\}`)
      );
      if (!ruleMatch) continue;
      const ruleBody = ruleMatch[1];
      const colorMatch = ruleBody.match(/color:\s*([^;]+)/);
      if (!colorMatch) continue;
      if (!/var\(--asv-/.test(colorMatch[1])) {
        hardcodedClasses.push({ cls, value: colorMatch[1].trim() });
      }
    }
    expect(hardcodedClasses).toEqual([]);
  });
});
