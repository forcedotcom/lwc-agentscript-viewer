import { LightningElement, api, track } from "lwc";
import { loadScript } from "lightning/platformResourceLoader";
import PARSER_RESOURCE from "@salesforce/resourceUrl/agentscriptParser";
import { getTokenClass } from "./tokenMap";

export default class AgentscriptViewer extends LightningElement {
  /** The raw .agent file content to display. */
  @api
  get content() {
    return this._content;
  }
  set content(value) {
    this._content = value || "";
    if (this._parserLoaded) {
      this._tokenize();
    }
  }

  /** Color theme: "light" or "dark". */
  @api theme = "light";

  /** Whether word-wrap is enabled. Accepts an initial value from the parent. */
  @api
  get wrapText() {
    return this._wrapText;
  }
  set wrapText(value) {
    this._wrapText = Boolean(value);
  }

  /** Parsed lines with token data for template rendering. */
  @track lines = [];

  /** Whether the "Copied!" feedback is showing. */
  copied = false;

  /** Whether the parser static resource has been loaded. */
  _parserLoaded = false;

  /** Internal content backing field. */
  _content = "";

  /** Internal wrap-text backing field. */
  _wrapText = true;

  // ── Lifecycle ───────────────────────────────────────────────────

  async connectedCallback() {
    if (this._parserLoaded) {
      return;
    }
    try {
      await loadScript(this, PARSER_RESOURCE);
      this._parserLoaded = true;
      if (this._content) {
        this._tokenize();
      }
    } catch (error) {
      console.error("AgentscriptViewer: Failed to load parser", error);
    }
  }

  // ── Computed properties ─────────────────────────────────────────

  get containerClass() {
    const classes = ["viewer"];
    if (this.theme === "dark") classes.push("dark-theme");
    if (this.wrapText) classes.push("wrap-text");
    return classes.join(" ");
  }

  get hasContent() {
    return this.lines.length > 0;
  }

  get copyButtonLabel() {
    return this.copied ? "Copied!" : "Copy";
  }

  get copyIconName() {
    return this.copied ? "utility:check" : "utility:copy_to_clipboard";
  }

  get wrapButtonClass() {
    return this.wrapText ? "copy-button wrap-button-active" : "copy-button";
  }

  get wrapButtonTitle() {
    return this.wrapText ? "Disable word wrap" : "Enable word wrap";
  }

  get wrapButtonLabel() {
    return this.wrapText ? "Wrap: On" : "Wrap: Off";
  }

  get wrapButtonAriaLabel() {
    return this.wrapText
      ? "Word wrap enabled. Click to disable."
      : "Word wrap disabled. Click to enable.";
  }

  get wrapTextString() {
    return this.wrapText ? "true" : "false";
  }

  // ── Actions ─────────────────────────────────────────────────────

  handleToggleWrap() {
    this._wrapText = !this._wrapText;
  }

  handleCopy() {
    if (!this._content) {
      return;
    }

    // navigator.clipboard requires secure context (HTTPS), which
    // Salesforce orgs always provide.
    navigator.clipboard
      .writeText(this._content)
      .then(() => {
        this.copied = true;
        // eslint-disable-next-line @lwc/lwc/no-async-operation
        setTimeout(() => {
          this.copied = false;
        }, 2000);
      })
      .catch((err) => {
        console.error("AgentscriptViewer: Copy failed", err);
      });
  }

  // ── Tokenization pipeline ───────────────────────────────────────

  /**
   * Parse the content and transform captures into a renderable
   * data structure of lines and tokens.
   *
   * Each line: { key, lineNumber, tokens: [{ key, text, className }] }
   *
   * The pipeline:
   * 1. Call parseAndHighlight() to get HighlightCapture[]
   * 2. Sort captures by position
   * 3. Split source into lines
   * 4. For each line, walk its captures and fill gaps with default tokens
   */
  _tokenize() {
    if (!this._content || !window.AgentscriptParser) {
      this.lines = [];
      return;
    }

    const source = this._content;
    const captures = window.AgentscriptParser.parseAndHighlight(source);
    const sourceLines = source.split("\n");

    // Sort captures by row, then column
    captures.sort((a, b) => {
      if (a.startRow !== b.startRow) return a.startRow - b.startRow;
      return a.startCol - b.startCol;
    });

    // Group captures by line
    const capturesByLine = new Map();
    for (const capture of captures) {
      // Only handle single-line captures for simplicity.
      // Multi-line captures (rare in AgentScript) are split per-line.
      const startLine = capture.startRow;
      const endLine = capture.endRow;

      for (let line = startLine; line <= endLine; line++) {
        if (!capturesByLine.has(line)) {
          capturesByLine.set(line, []);
        }
        const lineLength = sourceLines[line]?.length ?? 0;
        const startCol = line === startLine ? capture.startCol : 0;
        const endCol = line === endLine ? capture.endCol : lineLength;

        capturesByLine.get(line).push({
          name: capture.name,
          startCol: Math.max(0, Math.min(startCol, lineLength)),
          endCol: Math.max(0, Math.min(endCol, lineLength))
        });
      }
    }

    // Build renderable lines
    this.lines = sourceLines.map((lineText, lineIndex) => {
      const lineCaptures = capturesByLine.get(lineIndex) || [];
      const tokens = this._buildLineTokens(lineText, lineCaptures, lineIndex);

      return {
        key: `line-${lineIndex}`,
        lineNumber: lineIndex + 1,
        tokens
      };
    });
  }

  /**
   * Build an array of token objects for a single line of source code.
   * Fills gaps between captures with default-styled tokens so every
   * character in the line is represented.
   *
   * @param {string} lineText - The full text of the source line
   * @param {Array} captures - Captures on this line, sorted by startCol
   * @param {number} lineIndex - The 0-based line index (for key generation)
   * @returns {Array} Token objects: { key, text, className }
   */
  _buildLineTokens(lineText, captures, lineIndex) {
    const tokens = [];
    let cursor = 0;
    let tokenIndex = 0;

    for (const capture of captures) {
      const start = capture.startCol;
      const end = capture.endCol;

      // Skip invalid or zero-length captures
      if (start >= end || start < cursor) {
        continue;
      }

      // Fill gap before this capture with default token
      if (start > cursor) {
        tokens.push({
          key: `l${lineIndex}-t${tokenIndex++}`,
          text: lineText.slice(cursor, start),
          className: "token-default"
        });
      }

      // Add the highlighted token
      tokens.push({
        key: `l${lineIndex}-t${tokenIndex++}`,
        text: lineText.slice(start, end),
        className: getTokenClass(capture.name)
      });

      cursor = end;
    }

    // Fill remaining text after last capture
    if (cursor < lineText.length) {
      tokens.push({
        key: `l${lineIndex}-t${tokenIndex++}`,
        text: lineText.slice(cursor),
        className: "token-default"
      });
    }

    // Empty lines still need a token so the line renders with correct height
    if (tokens.length === 0) {
      tokens.push({
        key: `l${lineIndex}-t0`,
        text: "​", // zero-width space to preserve line height
        className: "token-default"
      });
    }

    return tokens;
  }
}
