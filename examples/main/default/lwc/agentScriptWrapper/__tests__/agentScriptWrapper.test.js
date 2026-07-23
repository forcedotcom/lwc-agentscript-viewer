import { createElement } from "@lwc/engine-dom";
import AgentScriptWrapper from "c/agentScriptWrapper";

describe("c-agent-script-wrapper", () => {
  afterEach(() => {
    // The jsdom instance is shared across test cases in a single file so reset the DOM
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
  });

  it("renders tiles when agent content is provided", () => {
    // Arrange
    const element = createElement("c-agent-script-wrapper", {
      is: AgentScriptWrapper
    });

    // Act
    document.body.appendChild(element);

    return Promise.resolve().then(() => {
      // Assert
      const tiles = element.shadowRoot.querySelectorAll(".agent-tile");
      expect(tiles.length).toBe(2);
    });
  });

  it("displays agent metadata correctly", async () => {
    // Arrange
    const element = createElement("c-agent-script-wrapper", {
      is: AgentScriptWrapper
    });

    // Act
    document.body.appendChild(element);

    // Wait for rendering
    await Promise.resolve();

    // Assert - verify tiles were rendered
    const tiles = element.shadowRoot.querySelectorAll(".agent-tile");
    expect(tiles.length).toBe(2);

    // Get all tile titles
    const titles = element.shadowRoot.querySelectorAll(".tile-title");
    expect(titles.length).toBe(2);

    // Check the first tile has correct metadata
    expect(titles[0].textContent).toBe("Astro Employee Assistant");
    expect(titles[1].textContent).toBe("NTO Service Agent");
  });

  it("expands tile when header is clicked", () => {
    // Arrange
    const element = createElement("c-agent-script-wrapper", {
      is: AgentScriptWrapper
    });
    document.body.appendChild(element);

    return Promise.resolve()
      .then(() => {
        // Act
        const tileHeader = element.shadowRoot.querySelector(".tile-header");
        tileHeader.click();

        return Promise.resolve();
      })
      .then(() => {
        // Assert
        const viewer = element.shadowRoot.querySelector("c-agentscript-viewer");
        expect(viewer).not.toBeNull();
      });
  });

  it("collapses expanded tile when header is clicked again", () => {
    // Arrange
    const element = createElement("c-agent-script-wrapper", {
      is: AgentScriptWrapper
    });
    document.body.appendChild(element);

    return Promise.resolve()
      .then(() => {
        const tileHeader = element.shadowRoot.querySelector(".tile-header");

        // Act - expand
        tileHeader.click();
        return Promise.resolve();
      })
      .then(() => {
        const tileHeader = element.shadowRoot.querySelector(".tile-header");

        // Act - collapse
        tileHeader.click();
        return Promise.resolve();
      })
      .then(() => {
        // Assert
        const viewer = element.shadowRoot.querySelector("c-agentscript-viewer");
        expect(viewer).toBeNull();
      });
  });

  it("parses agent_label from content", () => {
    // Arrange
    const element = createElement("c-agent-script-wrapper", {
      is: AgentScriptWrapper
    });
    document.body.appendChild(element);

    const testContent = [
      {
        id: "test1",
        content:
          'config:\n    agent_label: "Test Agent"\n    agent_type: "TestType"\n    description: "Test Description"'
      }
    ];

    // Act
    element.agentFileContent = testContent;

    return Promise.resolve().then(() => {
      // Assert
      const title = element.shadowRoot.querySelector(".tile-title");
      expect(title.textContent).toBe("Test Agent");

      const type = element.shadowRoot.querySelector(".tile-type");
      expect(type.textContent.trim()).toContain("TestType");

      const description = element.shadowRoot.querySelector(".tile-description");
      expect(description.textContent).toBe("Test Description");
    });
  });

  it("falls back to demo agents when empty content is provided", () => {
    // Arrange — App Builder often passes "" / []; demos must still render
    const element = createElement("c-agent-script-wrapper", {
      is: AgentScriptWrapper
    });
    element.agentFileContent = [];

    // Act
    document.body.appendChild(element);

    return Promise.resolve().then(() => {
      // Assert
      const tiles = element.shadowRoot.querySelectorAll(".agent-tile");
      expect(tiles.length).toBe(2);
      const emptyState = element.shadowRoot.querySelector(".empty-state");
      expect(emptyState).toBeNull();
    });
  });

  it("applies expanded class to tile when expanded", () => {
    // Arrange
    const element = createElement("c-agent-script-wrapper", {
      is: AgentScriptWrapper
    });
    document.body.appendChild(element);

    return Promise.resolve()
      .then(() => {
        // Assert - initially not expanded
        const tile = element.shadowRoot.querySelector(".agent-tile");
        expect(tile.classList.contains("expanded")).toBe(false);

        // Act - expand tile
        const tileHeader = element.shadowRoot.querySelector(".tile-header");
        tileHeader.click();
        return Promise.resolve();
      })
      .then(() => {
        // Assert - now expanded with full-width class
        const tile = element.shadowRoot.querySelector(".agent-tile.expanded");
        expect(tile).not.toBeNull();
        expect(tile.classList.contains("expanded")).toBe(true);
      });
  });
});
