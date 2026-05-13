# Integration Guide

This guide covers how to integrate the `agentscriptViewer` LWC into your Salesforce application.

## What You Get

The `force-app/` directory contains a single, self-contained component:

| Artifact                              | Purpose                                                         |
| ------------------------------------- | --------------------------------------------------------------- |
| `lwc/agentscriptViewer/`              | LWC that renders `.agent` file content with syntax highlighting |
| `staticresources/agentscriptParser.*` | Pre-compiled parser bundle (loaded at runtime)                  |

Deploy `force-app/` and you have everything needed. No additional dependencies required at runtime.

## Quick Start

### 1. Deploy the component

```bash
sf project deploy start -d force-app --target-org <your-org-alias>
```

### 2. Use in another LWC

```html
<template>
  <c-agentscript-viewer
    content="{myAgentFileContent}"
    theme="light"
  ></c-agentscript-viewer>
</template>
```

### 3. Use in Lightning App Builder

The component is exposed for drag-and-drop placement on:

- Record Pages
- App Pages
- Home Pages

## Public API

The component exposes three properties (`content`, `theme`, `wrapText`) and an `actions` slot for injecting custom buttons into the toolbar. It dispatches no custom events — all application behavior is handled by the parent.

For the full API surface including CSS custom properties, token classes, and accessibility details, see [`API_REFERENCE.md`](API_REFERENCE.md).

**Quick example — viewer with a custom action button:**

```html
<c-agentscript-viewer content="{agentContent}" theme="light">
  <lightning-button
    slot="actions"
    variant="brand"
    label="Open in Agentforce Studio"
    onclick="{handleOpenStudio}"
  ></lightning-button>
</c-agentscript-viewer>
```

## Integration Patterns

### Pattern 1: Single Viewer (Embedded in a Record Page)

Best for showing the agent script associated with a specific record.

```javascript
// myAgentRecordViewer.js
import { LightningElement, wire } from "lwc";
import getAgentScript from "@salesforce/apex/AgentScriptController.getScript";

export default class MyAgentRecordViewer extends LightningElement {
  agentContent = "";

  @wire(getAgentScript, { recordId: "$recordId" })
  wiredScript({ data }) {
    if (data) {
      this.agentContent = data;
    }
  }
}
```

```html
<!-- myAgentRecordViewer.html -->
<template>
  <lightning-card title="Agent Script">
    <c-agentscript-viewer content="{agentContent}"></c-agentscript-viewer>
  </lightning-card>
</template>
```

### Pattern 2: Gallery / Multi-Agent View

Best for browsing and comparing multiple agent scripts. See the `examples/` directory for a full working implementation.

```html
<template>
  <template for:each="{agents}" for:item="agent">
    <div key="{agent.id}" class="agent-card">
      <h3>{agent.name}</h3>
      <template if:true="{agent.isExpanded}">
        <c-agentscript-viewer content="{agent.content}">
          <lightning-button
            slot="actions"
            variant="brand"
            label="Use Template"
            onclick="{handleUseTemplate}"
          ></lightning-button>
        </c-agentscript-viewer>
      </template>
    </div>
  </template>
</template>
```

### Pattern 3: Dark Theme for Utility Bars

When placed in a utility bar or dark-themed container:

```html
<c-agentscript-viewer
  content="{agentContent}"
  theme="dark"
></c-agentscript-viewer>
```

## Providing Content

The `content` property accepts the raw text of an `.agent` file. How you source that content is up to your application:

- **Apex Controller** — Query a custom object or external service
- **Static Resource** — Bundle example `.agent` files for demos
- **Platform Event** — Real-time updates from a CI/CD pipeline
- **Connected App / API** — Fetch from a source control system

The component does not fetch data on its own. You provide the content; it renders it.

## Theming

The component uses CSS custom properties internally. The `theme` property toggles between pre-defined light and dark palettes. If you need further customization, you can override variables on the host element using standard LWC CSS encapsulation patterns.

## Deployment Considerations

- The parser bundle (`agentscriptParser.js`) is loaded via `lightning/platformResourceLoader` at runtime
- The Static Resource is cached aggressively by Salesforce CDN — after an update, users may need a hard refresh
- The component has **no Apex dependencies** — it is purely client-side
- Compatible with API version 62.0+

## Authoring Agent Script Templates

When creating agent script templates for your customers, keep in mind that certain fields are org-specific and should not be pre-filled in your templates.

### Service Agents and the Agent User Field

Service agents and other agent types that operate on behalf of a user require an **agent user** — the Salesforce user context under which the agent executes. This user determines the agent's data access permissions and is unique to each customer's org.

**When developing a template that requires an agent user, leave this field blank.** Partners should not populate the agent user in their templates because:

- Each customer org has different users, roles, and permission sets
- The agent user determines the security context and data access scope
- Customers must select an appropriate user that aligns with their org's access policies

The example service agent included in the `examples/` directory (`Astro Customer Service Agent`) demonstrates this pattern — the `config:` section defines the agent metadata but omits the agent user, leaving it for the customer to configure during agent creation in Agentforce Studio.

```
config:
    agent_label: "Astro Customer Service Agent"
    agent_template: "CustomerServiceAgent"
    developer_name: "customer_service_agent"
    agent_type: "CustomerServiceAgent"
    description: "Handles customer inquiries..."
    # agent_user is intentionally omitted — customers configure this in their org
```

> **Tip:** Call out any fields that customers need to configure post-creation in your setup page UI or documentation. This helps admins understand what they need to do after copying the template into Agentforce Studio.
