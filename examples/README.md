# Examples

This directory contains a **reference implementation** demonstrating how to use the `agentscriptViewer` component in a real application.

> **This is not the core component.** The deployable component lives in `force-app/`. This directory shows one way to integrate it.

## What's Included

```
examples/
├── main/default/
│   ├── lwc/
│   │   └── agentScriptWrapper/     # Multi-agent tile gallery with expand/collapse
│   ├── flexipages/
│   │   └── Create_Agents.flexipage  # App page showing the gallery
│   └── tabs/
│       └── Create_Agents.tab        # Custom tab for the app page
```

## agentScriptWrapper

A gallery-style component that:

- Displays multiple agent scripts as collapsible tiles in a responsive grid
- Expands a tile to full width when clicked, revealing the `agentscriptViewer`
- Injects a "Create Agent" button via the viewer's `actions` slot
- Demonstrates parsing agent metadata (label, type, description) from file content

### Key Patterns Demonstrated

1. **Using the `actions` slot** — The wrapper passes a `lightning-button` into the viewer's toolbar
2. **Responsive grid layout** — Tiles use CSS Grid with `auto-fill` for adaptive columns
3. **Expand-to-full-width** — Expanded tiles span `grid-column: 1 / -1`
4. **Smooth transitions** — CSS animation for content reveal on expand
5. **Metadata extraction** — Parsing the `config:` block to populate tile headers

## Deploying the Examples

To deploy both the core component and the examples:

```bash
sf project deploy start --target-org <your-org-alias>
```

To deploy only the core component (without examples):

```bash
sf project deploy start -d force-app --target-org <your-org-alias>
```

To deploy only the examples (requires the core component already deployed):

```bash
sf project deploy start -d examples --target-org <your-org-alias>
```

## Customizing for Your Use Case

The wrapper uses hard-coded sample data for demonstration. In a real application, you would:

1. Replace `_agentFileContent` with a `@wire` call to an Apex controller
2. Implement the `handleCreateAgent` method to navigate to your agent creation flow
3. Adjust the tile metadata display to match your data model
