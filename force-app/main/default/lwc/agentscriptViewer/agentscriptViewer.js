import { LightningElement, api, track } from "lwc";
import { loadScript } from "lightning/platformResourceLoader";
import PARSER_RESOURCE from "@salesforce/resourceUrl/agentscriptParser";
import { getTokenClass } from "./tokenMap";

export default class AgentscriptViewer extends LightningElement {
  /**
   * The raw .agent file content to display.
   * Named agentFileContent (not "content") because LWC does not reliably
   * bind a public API named "content" from parent markup attributes.
   */
  @api
  get agentFileContent() {
    return this._content;
  }
  set agentFileContent(value) {
    this._content = value || "";
    this._tokenize();
  }

  /** @deprecated Use agentFileContent. Kept for JS property assignment / tests. */
  @api
  get content() {
    return this._content;
  }
  set content(value) {
    this._content = value || "";
    this._tokenize();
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

  async connectedCallback() {
    if (this._content) {
      this._tokenize();
    }
    if (this._parserLoaded) {
      return;
    }
    try {
      await loadScript(this, PARSER_RESOURCE);
    } catch (error) {
      console.error("AgentscriptViewer: Failed to load parser", error);
    } finally {
      this._parserLoaded = true;
      if (this._content) {
        this._tokenize();
      }
    }
  }

  _getParser() {
    try {
      const parser = globalThis?.AgentscriptParser;
      if (parser && typeof parser.parseAndHighlight === "function") {
        return parser;
      }
    } catch (error) {
      console.error("AgentscriptViewer: Unable to access parser global", error);
    }
    return null;
  }

  get containerClass() {
    const classes = ["viewer"];
    if (this.theme === "dark") classes.push("dark-theme");
    if (this.wrapText) classes.push("wrap-text");
    return classes.join(" ");
  }

  get hasContent() {
    return this.lines.length > 0;
  }

  get emptyStateMessage() {
    if (this._content) {
      return `Content received (${this._content.length} chars) but failed to render.`;
    }
    return "No .agent file content to display.";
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

  handleToggleWrap() {
    this._wrapText = !this._wrapText;
  }

  handleCopy() {
    if (!this._content) {
      return;
    }

    this._copyToClipboard(this._content)
      .then((ok) => {
        if (!ok) {
          return;
        }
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

  /**
   * Copy text using Clipboard API when available; otherwise fall back to
   * execCommand. navigator.clipboard is often unavailable under LWS/Locker,
   * and calling writeText on undefined throws a sync error ("Script error").
   */
  async _copyToClipboard(text) {
    const clipboard = globalThis?.navigator?.clipboard;
    if (clipboard && typeof clipboard.writeText === "function") {
      try {
        await clipboard.writeText(text);
        return true;
      } catch (error) {
        // Fall through to legacy path (permissions / insecure context).
        console.warn(
          "AgentscriptViewer: clipboard.writeText failed, using fallback",
          error
        );
      }
    }
    return this._copyWithExecCommand(text);
  }

  _copyWithExecCommand(text) {
    // LWS rejects document.createElement() nodes appended into the shadow
    // root. Use a template-owned textarea instead.
    const textarea =
      this.refs?.copyHelper ||
      this.template.querySelector("textarea.copy-helper");
    if (!textarea) {
      return false;
    }

    const previousValue = textarea.value;
    textarea.value = text;
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);

    let ok = false;
    try {
      ok = document.execCommand("copy");
    } finally {
      textarea.value = previousValue;
      textarea.blur();
    }
    return ok;
  }

  _tokenize() {
    if (!this._content) {
      this.lines = [];
      return;
    }

    try {
      const source = this._content;
      const parser = this._getParser();

      if (!parser) {
        this.lines = this._plainLines(source);
        return;
      }

      const captures = parser.parseAndHighlight(source);
      const sourceLines = source.split("\n");

      captures.sort((a, b) => {
        if (a.startRow !== b.startRow) return a.startRow - b.startRow;
        return a.startCol - b.startCol;
      });

      const capturesByLine = new Map();
      for (const capture of captures) {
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

      this.lines = sourceLines.map((lineText, lineIndex) => {
        const lineCaptures = capturesByLine.get(lineIndex) || [];
        const tokens = this._buildLineTokens(lineText, lineCaptures, lineIndex);

        return {
          key: `line-${lineIndex}`,
          lineNumber: lineIndex + 1,
          tokens
        };
      });
    } catch (error) {
      console.error("AgentscriptViewer: Tokenize failed", error);
      this.lines = this._plainLines(this._content);
    }
  }

  _plainLines(source) {
    return source.split("\n").map((lineText, lineIndex) => ({
      key: `line-${lineIndex}`,
      lineNumber: lineIndex + 1,
      tokens: [
        {
          key: `token-${lineIndex}-0`,
          text: lineText.length > 0 ? lineText : " ",
          className: "token-default"
        }
      ]
    }));
  }

  _buildLineTokens(lineText, captures, lineIndex) {
    const tokens = [];
    let cursor = 0;
    let tokenIndex = 0;

    for (const capture of captures) {
      const start = capture.startCol;
      const end = capture.endCol;

      if (start >= end || start < cursor) {
        continue;
      }

      if (start > cursor) {
        tokens.push({
          key: `l${lineIndex}-t${tokenIndex++}`,
          text: lineText.slice(cursor, start),
          className: "token-default"
        });
      }

      tokens.push({
        key: `l${lineIndex}-t${tokenIndex++}`,
        text: lineText.slice(start, end),
        className: getTokenClass(capture.name)
      });

      cursor = end;
    }

    if (cursor < lineText.length) {
      tokens.push({
        key: `l${lineIndex}-t${tokenIndex++}`,
        text: lineText.slice(cursor),
        className: "token-default"
      });
    }

    if (tokens.length === 0) {
      tokens.push({
        key: `l${lineIndex}-t0`,
        text: "​",
        className: "token-default"
      });
    }

    return tokens;
  }
}
