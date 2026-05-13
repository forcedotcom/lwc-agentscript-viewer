# API Reference — `c-agentscript-viewer`

## Component Summary

A read-only code viewer for `.agent` files with syntax highlighting, line numbers, word-wrap toggle, and copy-to-clipboard. Designed as a composable display primitive that can be embedded in any Lightning context.

## Properties (`@api`)

### `content`

|              |                              |
| ------------ | ---------------------------- |
| **Type**     | `String`                     |
| **Default**  | `""`                         |
| **Reactive** | Yes — re-tokenizes on change |

The raw text content of an `.agent` file. When set or updated, the component parses the content and renders it with syntax highlighting.

```html
<c-agentscript-viewer content="{myAgentScript}"></c-agentscript-viewer>
```

### `theme`

|             |                     |
| ----------- | ------------------- |
| **Type**    | `String`            |
| **Default** | `"light"`           |
| **Values**  | `"light"`, `"dark"` |

Controls the color scheme. Applies a CSS class that switches token colors, backgrounds, and borders.

### `wrapText`

|             |           |
| ----------- | --------- |
| **Type**    | `Boolean` |
| **Default** | `false`   |

Sets the initial word-wrap state. Users can toggle wrap interactively via the toolbar button; this property sets the starting state.

## Slots

### `actions`

A named slot positioned on the left side of the toolbar. Use it to inject application-specific action buttons.

```html
<c-agentscript-viewer content="{script}">
  <lightning-button
    slot="actions"
    label="Deploy"
    onclick="{handleDeploy}"
  ></lightning-button>
  <lightning-button
    slot="actions"
    variant="brand"
    label="Create"
    onclick="{handleCreate}"
  ></lightning-button>
</c-agentscript-viewer>
```

**Slot placement:**

```
┌─────────────────────────────────────────────────────────┐
│ [Copy] │ [slot:actions]                    [Wrap: Off]  │
├─────────────────────────────────────────────────────────┤
│  1 │ system:                                            │
│  2 │     instructions: |You are...                      │
│  3 │                                                    │
└─────────────────────────────────────────────────────────┘
```

## Built-in Toolbar Controls

These controls are always present and do not require configuration:

### Copy Button

Copies the raw `content` text to the clipboard.

- Shows "Copy" label by default
- Shows "Copied!" with a checkmark icon for 2 seconds after successful copy
- Uses `navigator.clipboard.writeText()` (requires HTTPS — standard in Salesforce orgs)

### Wrap Toggle

A stateful toggle button that enables/disables word wrapping.

- **Visual state**: Blue highlight when active, neutral when inactive
- **Label**: Shows "Wrap: On" or "Wrap: Off"
- **Accessibility**: `aria-pressed` attribute reflects current state; `aria-label` provides full context for screen readers

## CSS Custom Properties

The component uses internal CSS custom properties for theming. These are scoped within the component's shadow DOM and toggled by the `theme` property:

| Property            | Light Value | Dark Value | Purpose            |
| ------------------- | ----------- | ---------- | ------------------ |
| `--asv-bg`          | `#ffffff`   | `#1e1e1e`  | Background         |
| `--asv-fg`          | `#24292f`   | `#d4d4d4`  | Default text       |
| `--asv-line-number` | `#6b7783`   | `#858585`  | Line number text   |
| `--asv-border`      | `#e1e4e8`   | `#3e3e3e`  | Borders            |
| `--asv-toolbar-bg`  | `#f6f8fa`   | `#252526`  | Toolbar background |
| `--asv-keyword`     | `#a626a4`   | `#c586c0`  | Keywords           |
| `--asv-string`      | `#a31415`   | `#ce9178`  | String literals    |
| `--asv-comment`     | `#6b7783`   | `#6a9955`  | Comments           |
| `--asv-function`    | `#b45309`   | `#dcdcaa`  | Function names     |

## Token Classes

The component applies CSS classes to syntax tokens. These are internal implementation details but documented here for reference:

| Class                         | Applies to                                    |
| ----------------------------- | --------------------------------------------- |
| `.token-keyword`              | `system`, `config`, `start_agent`, `subagent` |
| `.token-keyword-block`        | Block-level keywords                          |
| `.token-keyword-blockname`    | Block names                                   |
| `.token-keyword-modification` | Modification keywords                         |
| `.token-type`                 | Type annotations                              |
| `.token-function`             | Function/action names                         |
| `.token-variable`             | Variable references                           |
| `.token-string`               | String literals                               |
| `.token-number`               | Numeric values                                |
| `.token-operator`             | Operators                                     |
| `.token-comment`              | Comments                                      |
| `.token-namespace`            | Namespace references                          |
| `.token-property`             | Property names                                |
| `.token-decorator`            | Decorators                                    |
| `.token-default`              | Unmatched text                                |

## Dependencies

| Dependency          | Type            | Loaded via                         |
| ------------------- | --------------- | ---------------------------------- |
| `agentscriptParser` | Static Resource | `lightning/platformResourceLoader` |

The parser is loaded once on `connectedCallback`. Subsequent content changes do not reload the parser — they only re-tokenize.

## Browser Support

Matches standard Salesforce Lightning Experience browser support:

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Accessibility

- Line numbers use `user-select: none` to prevent accidental selection during copy
- Wrap toggle uses `aria-pressed` and descriptive `aria-label`
- Copy button provides visual and text feedback
- All interactive elements are keyboard-focusable with visible focus indicators
- Color contrast meets WCAG AA in both themes
