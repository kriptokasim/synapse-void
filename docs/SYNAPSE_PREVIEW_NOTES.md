# Synapse Preview & Inspector Notes

## Discovery
- **Source**: `~/synapse/apps/desktop/src/App.tsx`
- **Inspector Script**: `~/synapse/apps/desktop/src/ai/inspector.ts`

## Architecture
1.  **Preview**:
    - Implemented as an `<iframe>` pointing to `http://localhost:8000` (configurable).
    - Refreshes by updating `key` prop.
    - Injects `INSPECTOR_SCRIPT` on `load`.

2.  **Inspector**:
    - `INSPECTOR_SCRIPT` is an IIFE injected into the iframe.
    - Listens for `TOGGLE_INSPECTOR` message to enable/disable.
    - On `click`, prevents default, calculates a CSS selector (ID > Class > Nth-child), and sends `ELEMENT_CLICKED` to parent.
    - Payload: `{ tag, id, className, text, selector, snippet }`.

3.  **Mapping Logic (Heuristic)**:
    - `App.tsx` receives `ELEMENT_CLICKED`.
    - It searches the *current active file content* for the tag and ID/Class.
    - If found, it calculates the line number and sets `selectedContext`.
    - It also populates the Chat Input with a prompt about the element.

## Porting Strategy for `synapse-void`
- **Extension**: `synapse-preview`
- **Webview**:
    - Hosts the `iframe`.
    - Manages `INSPECTOR_SCRIPT` injection.
    - Forwards `ELEMENT_CLICKED` to Extension Host.
- **Extension Host**:
    - Registers `synapsePreview.open` command.
    - Creates `WebviewPanel`.
    - Listens for messages from Webview.
    - On `ELEMENT_CLICKED`:
        - Gets active text editor.
        - Runs the heuristic search (regex/string match) to find the line.
        - Reveals the line in the editor.
