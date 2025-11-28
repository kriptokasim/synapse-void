# Synapse Preview Extension

This extension integrates Synapse's UI Preview and Inspector features into Void.

## Features
- **Live Preview**: View your running web app (localhost) inside a VS Code panel.
- **Inspector**: Click elements in the preview to jump to their definition in the code.

## Architecture

### Webview (React App)
- Located in `media/`.
- Renders an `<iframe>` to the user's dev server.
- Injects `inspector.js` into the iframe to capture clicks.
- Communicates with VS Code via `acquireVsCodeApi()`.

### Extension Host (`src/extension.ts`)
- Registers `synapsePreview.open`.
- Handles messages:
    - `onInfo`: Log messages.
    - `onElementClicked`:
        - Receives element metadata (tag, id, class, snippet).
        - Scans the active document for a match.
        - Reveals the line in the editor.

## Configuration
- `synapsePreview.devUrl`: URL to preview (default: `http://localhost:3000` or `8000`).

## Development
1.  Build webview: `npm run build-webview` (in extension folder).
2.  Compile extension: `npm run compile`.
3.  Run in VS Code.
