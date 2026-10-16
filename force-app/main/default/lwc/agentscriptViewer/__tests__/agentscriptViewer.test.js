import { createElement } from "lwc";
import AgentscriptViewer from "c/agentscriptViewer";

// Mock loadScript — resolves immediately. The global parser is set up in beforeEach
// because jest.mock factories cannot reference out-of-scope variables like `window`.
jest.mock(
  "lightning/platformResourceLoader",
  () => ({
    loadScript: jest.fn(() => Promise.resolve())
  }),
  { virtual: true }
);

// Mock the static resource URL
jest.mock(
  "@salesforce/resourceUrl/agentscriptParser",
  () => ({ default: "/mock/agentscriptParser.js" }),
  { virtual: true }
);

/**
 * Minimal parser mock that produces realistic captures.
 * Mimics the behavior of window.AgentscriptParser.parseAndHighlight().
 */
function mockParseAndHighlight(source) {
  if (!source || !source.trim()) return [];

  const captures = [];
  const lines = source.split("\n");

  lines.forEach((line, row) => {
    // Detect section keywords at start of line (e.g. "system:", "config:")
    const sectionMatch = line.match(
      /^(system|config|variables|language|start_agent\s+\w+|subagent\s+\w+)(:)/
    );
    if (sectionMatch) {
      captures.push({
        name: "keyword.block",
        text: sectionMatch[1],
        startRow: row,
        startCol: 0,
        endRow: row,
        endCol: sectionMatch[1].length
      });
      captures.push({
        name: "punctuation.delimiter",
        text: ":",
        startRow: row,
        startCol: sectionMatch[1].length,
        endRow: row,
        endCol: sectionMatch[1].length + 1
      });
      return;
    }

    // Detect quoted strings
    const stringRegex = /"[^"]*"/g;
    let match;
    while ((match = stringRegex.exec(line)) !== null) {
      captures.push({
        name: "string",
        text: match[0],
        startRow: row,
        startCol: match.index,
        endRow: row,
        endCol: match.index + match[0].length
      });
    }

    // Detect indented keys (e.g. "    instructions:")
    const keyMatch = line.match(/^(\s+)(\w+)(:)/);
    if (keyMatch) {
      const offset = keyMatch[1].length;
      captures.push({
        name: "key",
        text: keyMatch[2],
        startRow: row,
        startCol: offset,
        endRow: row,
        endCol: offset + keyMatch[2].length
      });
    }
  });

  return captures;
}

const SAMPLE_CONTENT = `system:
    instructions: "You are an AI Agent."

config:
    developer_name: "Test_Agent"`;

// Flush all pending microtasks and macrotasks
async function flushPromises() {
  return new Promise((resolve) => {
    // eslint-disable-next-line @lwc/lwc/no-async-operation
    setTimeout(resolve, 0);
  });
}

function createComponent(props = {}) {
  const element = createElement("c-agentscript-viewer", {
    is: AgentscriptViewer
  });
  Object.assign(element, props);
  document.body.appendChild(element);
  return element;
}

beforeEach(() => {
  // Set up the global parser mock before each test.
  // This simulates what loadScript does at runtime: populate a global.
  window.AgentscriptParser = {
    parseAndHighlight: jest.fn(mockParseAndHighlight)
  };
});

afterEach(() => {
  while (document.body.firstChild) {
    document.body.removeChild(document.body.firstChild);
  }
  jest.clearAllMocks();
  delete window.AgentscriptParser;
});

describe("c-agentscript-viewer", () => {
  describe("rendering", () => {
    it("shows empty state when no content is provided", async () => {
      const element = createComponent();
      await flushPromises();

      const emptyState = element.shadowRoot.querySelector(".empty-state");
      expect(emptyState).not.toBeNull();
      expect(emptyState.textContent).toContain("No .agent file content");
    });

    it("renders highlighted lines when content is provided", async () => {
      const element = createComponent({ content: SAMPLE_CONTENT });
      await flushPromises();

      const codeLines = element.shadowRoot.querySelectorAll(".code-line");
      // 5 lines in SAMPLE_CONTENT (including blank line)
      expect(codeLines.length).toBe(5);
    });

    it("renders line numbers starting from 1", async () => {
      const element = createComponent({ content: SAMPLE_CONTENT });
      await flushPromises();

      const lineNumbers = element.shadowRoot.querySelectorAll(".line-number");
      expect(lineNumbers.length).toBe(5);
      expect(lineNumbers[0].textContent).toBe("1");
      expect(lineNumbers[1].textContent).toBe("2");
      expect(lineNumbers[4].textContent).toBe("5");
    });

    it("produces spans with token CSS classes", async () => {
      const element = createComponent({ content: SAMPLE_CONTENT });
      await flushPromises();

      // The first line "system:" should have keyword.block -> token-keyword-block
      const firstLine = element.shadowRoot.querySelector(".code-line");
      const spans = firstLine.querySelectorAll(".line-content span");
      const classNames = Array.from(spans).map((s) => s.className);
      expect(classNames).toContain("token-keyword-block");
    });

    it("fills gaps between captures with token-default", async () => {
      const element = createComponent({ content: SAMPLE_CONTENT });
      await flushPromises();

      // Line 2 "    instructions: ..." has leading whitespace -> token-default
      const allLines = element.shadowRoot.querySelectorAll(".code-line");
      const secondLine = allLines[1];
      const spans = secondLine.querySelectorAll(".line-content span");
      const firstSpan = spans[0];
      // Leading whitespace should be token-default
      expect(firstSpan.className).toBe("token-default");
    });
  });

  describe("theme", () => {
    it("applies light theme class by default", async () => {
      const element = createComponent({ content: SAMPLE_CONTENT });
      await flushPromises();

      const container = element.shadowRoot.querySelector(".viewer");
      expect(container).not.toBeNull();
      expect(container.classList.contains("dark-theme")).toBe(false);
    });

    it("applies dark-theme class when theme is dark", async () => {
      const element = createComponent({
        content: SAMPLE_CONTENT,
        theme: "dark"
      });
      await flushPromises();

      const container = element.shadowRoot.querySelector(".viewer");
      expect(container.classList.contains("dark-theme")).toBe(true);
    });
  });

  describe("word wrap toggle", () => {
    it("does not apply wrap-text class when explicitly false", async () => {
      const element = createComponent({
        content: SAMPLE_CONTENT,
        wrapText: false
      });
      await flushPromises();

      const container = element.shadowRoot.querySelector(".viewer");
      expect(container.classList.contains("wrap-text")).toBe(false);
    });

    it("applies wrap-text class when wrapText is true", async () => {
      const element = createComponent({
        content: SAMPLE_CONTENT,
        wrapText: true
      });
      await flushPromises();

      const container = element.shadowRoot.querySelector(".viewer");
      expect(container.classList.contains("wrap-text")).toBe(true);
    });

    it("toggles wrap-text class when wrap button is clicked", async () => {
      const element = createComponent({
        content: SAMPLE_CONTENT,
        wrapText: false
      });
      await flushPromises();

      const container = element.shadowRoot.querySelector(".viewer");
      expect(container.classList.contains("wrap-text")).toBe(false);

      // Click the wrap button (query by title attribute)
      const wrapButton = element.shadowRoot.querySelector(
        "button[title='Enable word wrap']"
      );
      expect(wrapButton).not.toBeNull();
      wrapButton.click();
      await flushPromises();

      expect(container.classList.contains("wrap-text")).toBe(true);
    });

    it("renders wrap button with active style when wrapText is true", async () => {
      const element = createComponent({
        content: SAMPLE_CONTENT,
        wrapText: true
      });
      await flushPromises();

      const wrapButton = element.shadowRoot.querySelector(
        "button[title='Disable word wrap']"
      );
      expect(wrapButton).not.toBeNull();
      expect(wrapButton.classList.contains("wrap-button-active")).toBe(true);
      expect(wrapButton.getAttribute("aria-pressed")).toBe("true");
      expect(wrapButton.textContent).toContain("Wrap: On");
    });

    it("has proper accessibility attributes when wrap is off", async () => {
      const element = createComponent({
        content: SAMPLE_CONTENT,
        wrapText: false
      });
      await flushPromises();

      const wrapButton = element.shadowRoot.querySelector(
        "button[title='Enable word wrap']"
      );
      expect(wrapButton).not.toBeNull();
      expect(wrapButton.getAttribute("aria-pressed")).toBe("false");
      expect(wrapButton.getAttribute("aria-label")).toBe(
        "Word wrap disabled. Click to enable."
      );
      expect(wrapButton.textContent).toContain("Wrap: Off");
    });

    it("updates accessibility attributes when toggled", async () => {
      const element = createComponent({
        content: SAMPLE_CONTENT,
        wrapText: false
      });
      await flushPromises();

      const wrapButton = element.shadowRoot.querySelector(
        "button[title='Enable word wrap']"
      );
      expect(wrapButton).not.toBeNull();

      // Initially off
      expect(wrapButton.getAttribute("aria-pressed")).toBe("false");

      // Toggle on
      wrapButton.click();
      await flushPromises();

      const wrapButtonAfter = element.shadowRoot.querySelector(
        "button[title='Disable word wrap']"
      );
      expect(wrapButtonAfter).not.toBeNull();
      expect(wrapButtonAfter.getAttribute("aria-pressed")).toBe("true");
      expect(wrapButtonAfter.getAttribute("aria-label")).toBe(
        "Word wrap enabled. Click to disable."
      );
      expect(wrapButtonAfter.textContent).toContain("Wrap: On");
    });
  });

  describe("copy button", () => {
    it("renders a copy button when content is present", async () => {
      const element = createComponent({ content: SAMPLE_CONTENT });
      await flushPromises();

      const copyButton = element.shadowRoot.querySelector(
        "lightning-button[title='Copy']"
      );
      expect(copyButton).not.toBeNull();
      expect(copyButton.variant).toBe("brand");
    });

    it("calls navigator.clipboard.writeText on click", async () => {
      const writeTextMock = jest.fn(() => Promise.resolve());
      Object.assign(navigator, {
        clipboard: { writeText: writeTextMock }
      });

      const element = createComponent({ content: SAMPLE_CONTENT });
      await flushPromises();

      const copyButton = element.shadowRoot.querySelector(
        "lightning-button[title='Copy']"
      );
      copyButton.click();
      await flushPromises();

      expect(writeTextMock).toHaveBeenCalledWith(SAMPLE_CONTENT);
    });

    it("falls back to execCommand when clipboard API is missing", async () => {
      const execMock = jest.fn(() => true);
      Object.assign(navigator, { clipboard: undefined });
      document.execCommand = execMock;

      const element = createComponent({ content: SAMPLE_CONTENT });
      await flushPromises();

      const copyButton = element.shadowRoot.querySelector(
        "lightning-button[title='Copy']"
      );
      copyButton.click();
      await flushPromises();

      expect(execMock).toHaveBeenCalledWith("copy");
      const helper = element.shadowRoot.querySelector("textarea.copy-helper");
      expect(helper).not.toBeNull();
    });
  });

  describe("content updates", () => {
    it("re-tokenizes when content changes", async () => {
      const element = createComponent({ content: "system:" });
      await flushPromises();

      let codeLines = element.shadowRoot.querySelectorAll(".code-line");
      expect(codeLines.length).toBe(1);

      // Update content
      element.content = "system:\nconfig:";
      await flushPromises();

      codeLines = element.shadowRoot.querySelectorAll(".code-line");
      expect(codeLines.length).toBe(2);
    });

    it("shows empty state when content is cleared", async () => {
      const element = createComponent({ content: SAMPLE_CONTENT });
      await flushPromises();

      element.content = "";
      await flushPromises();

      const emptyState = element.shadowRoot.querySelector(".empty-state");
      expect(emptyState).not.toBeNull();
    });
  });

  describe("parser loading", () => {
    it("calls loadScript with the parser resource", async () => {
      // Get a fresh reference and clear any prior calls from other suites
      const platformResourceLoader = require("lightning/platformResourceLoader");
      platformResourceLoader.loadScript.mockClear();

      createComponent({ content: SAMPLE_CONTENT });
      await flushPromises();

      expect(platformResourceLoader.loadScript).toHaveBeenCalled();
    });
  });

  describe("actions slot", () => {
    it("renders a slot for custom actions", async () => {
      const element = createComponent({ content: SAMPLE_CONTENT });
      await flushPromises();

      const slot = element.shadowRoot.querySelector('slot[name="actions"]');
      expect(slot).not.toBeNull();
    });
  });
});
