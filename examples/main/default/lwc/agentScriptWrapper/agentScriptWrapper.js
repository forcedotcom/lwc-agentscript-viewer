import { LightningElement, api, track } from "lwc";
import { DEMO_AGENTS } from "./demoAgents";

export default class AgentScriptWrapper extends LightningElement {
  /** Override source; null/empty means use DEMO_AGENTS. */
  _agentFileContent = null;


  @track agentTiles = [];
  @track expandedTileId = null;

  connectedCallback() {
    this.processAgentContent();
  }

  @api
  get agentFileContent() {
    return this._agentFileContent;
  }
  set agentFileContent(value) {
    // App Builder / FlexiPage pass an empty String for unset design attributes.
    // Never overwrite with empty values — fall back to DEMO_AGENTS instead.
    if (Array.isArray(value) && value.length > 0) {
      this._agentFileContent = value;
    } else if (typeof value === "string" && value.trim().length > 0) {
      this._agentFileContent = [{ id: "1", content: value }];
    } else {
      this._agentFileContent = null;
    }
    this.processAgentContent();
  }

  /** Agents to render: explicit override, otherwise built-in demos. */
  get _agents() {
    if (Array.isArray(this._agentFileContent) && this._agentFileContent.length) {
      return this._agentFileContent;
    }
    return DEMO_AGENTS;
  }

  processAgentContent() {
    const agents = this._agents;
    this.agentTiles = agents.map((agent) => {
      const metadata = this.parseAgentMetadata(agent.content);
      const isExpanded = this.expandedTileId === agent.id;
      return {
        id: agent.id,
        title: metadata.agent_label || "Untitled Agent",
        agentType: metadata.agent_type || "N/A",
        description: metadata.description || "No description available",
        content: agent.content,
        isExpanded: isExpanded,
        tileClass: isExpanded ? "agent-tile expanded" : "agent-tile",
        expandIconName: isExpanded
          ? "utility:contract_alt"
          : "utility:expand_alt",
        expandAltText: isExpanded ? "Collapse" : "Expand"
      };
    });
  }

  parseAgentMetadata(content) {
    const metadata = {
      agent_label: "",
      agent_type: "",
      description: ""
    };

    if (!content) return metadata;

    // Helper to extract value between quotes
    const extractValue = (text, key) => {
      const keyIndex = text.indexOf(key + ":");
      if (keyIndex === -1) return "";

      let start = keyIndex + key.length + 1;

      // Find the first quote after the key (char codes: 34=”, 8220=”, 8221=”)
      while (start < text.length) {
        const code = text.charCodeAt(start);
        if (code === 34 || code === 8220 || code === 8221) {
          break;
        }
        start++;
      }

      if (start >= text.length) return "";

      start++; // Move past the opening quote
      let end = start;

      // Find the closing quote
      while (end < text.length) {
        const code = text.charCodeAt(end);
        if (code === 34 || code === 8220 || code === 8221) {
          break;
        }
        end++;
      }

      return text.substring(start, end);
    };

    // Only look in the config section
    const configStart = content.indexOf("config:");
    if (configStart === -1) return metadata;

    // Find the end of config section (next top-level key)
    let configEnd = content.length;
    const nextSectionMatch = content
      .substring(configStart + 7)
      .match(/\n[a-z_]+:/);
    if (nextSectionMatch) {
      configEnd = configStart + 7 + nextSectionMatch.index;
    }

    const configSection = content.substring(configStart, configEnd);

    metadata.agent_label = extractValue(configSection, "agent_label");
    const hasAgentUser = configSection.indexOf("default_agent_user:") !== -1;
    metadata.agent_type =
      extractValue(configSection, "agent_type") ||
      (hasAgentUser ? "AgentforceServiceAgent" : "");
    metadata.description = extractValue(configSection, "description");

    return metadata;
  }

  handleTileToggle(event) {
    const tileId = event.currentTarget.dataset.id;

    if (this.expandedTileId === tileId) {
      this.expandedTileId = null;
    } else {
      this.expandedTileId = tileId;
    }

    this.processAgentContent();
  }

  get hasAgents() {
    return this.agentTiles && this.agentTiles.length > 0;
  }
}

