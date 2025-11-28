import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
    console.log('Synapse Preview extension is active');

    context.subscriptions.push(
        vscode.commands.registerCommand('synapsePreview.open', () => {
            SynapsePreviewPanel.createOrShow(context.extensionUri);
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('synapsePreview.toggleInspector', () => {
            if (SynapsePreviewPanel.currentPanel) {
                SynapsePreviewPanel.currentPanel.toggleInspector();
            }
        })
    );
}

class SynapsePreviewPanel {
    public static currentPanel: SynapsePreviewPanel | undefined;
    public static readonly viewType = 'synapsePreview';

    private readonly _panel: vscode.WebviewPanel;
    private readonly _extensionUri: vscode.Uri;
    private _disposables: vscode.Disposable[] = [];

    public static createOrShow(extensionUri: vscode.Uri) {
        const column = vscode.window.activeTextEditor
            ? vscode.ViewColumn.Beside
            : undefined;

        // If we already have a panel, show it.
        if (SynapsePreviewPanel.currentPanel) {
            SynapsePreviewPanel.currentPanel._panel.reveal(column);
            return;
        }

        // Otherwise, create a new panel.
        const panel = vscode.window.createWebviewPanel(
            SynapsePreviewPanel.viewType,
            'Synapse Preview',
            column || vscode.ViewColumn.One,
            {
                enableScripts: true,
                localResourceRoots: [vscode.Uri.joinPath(extensionUri, 'media')]
            }
        );

        SynapsePreviewPanel.currentPanel = new SynapsePreviewPanel(panel, extensionUri);
    }

    private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri) {
        this._panel = panel;
        this._extensionUri = extensionUri;

        // Set the webview's initial html content
        this._update();

        // Listen for when the panel is disposed
        // This happens when the user closes the panel or when the panel is closed programmatically
        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);

        // Handle messages from the webview
        this._panel.webview.onDidReceiveMessage(
            message => {
                switch (message.type) {
                    case 'alert':
                        vscode.window.showErrorMessage(message.text);
                        return;
                    case 'ELEMENT_CLICKED':
                        this._handleElementClick(message.payload);
                        return;
                }
            },
            null,
            this._disposables
        );
    }

    public toggleInspector() {
        this._panel.webview.postMessage({ type: 'TOGGLE_INSPECTOR' });
    }

    private async _handleElementClick(payload: any) {
        // payload: { tag, text }
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showInformationMessage(`Clicked ${payload.tag}: ${payload.text}`);
            return;
        }

        const document = editor.document;
        const text = document.getText();
        const lines = text.split('\n');

        // Heuristic Search
        // 1. Try to find the exact text content
        // 2. Try to find the tag

        let targetLine = -1;

        // Simple search for text content if it's long enough
        if (payload.text && payload.text.length > 5) {
            const cleanText = payload.text.trim().substring(0, 20);
            for (let i = 0; i < lines.length; i++) {
                if (lines[i].includes(cleanText)) {
                    targetLine = i;
                    break;
                }
            }
        }

        // Fallback: Search for the tag
        if (targetLine === -1) {
            const tagRegex = new RegExp(`<${payload.tag}\\b`, 'i');
            for (let i = 0; i < lines.length; i++) {
                if (tagRegex.test(lines[i])) {
                    targetLine = i;
                    // Don't break immediately, maybe try to find one near the cursor? 
                    // For now, just taking the first one is the MVP behaviour.
                    break;
                }
            }
        }

        if (targetLine !== -1) {
            const range = new vscode.Range(targetLine, 0, targetLine, lines[targetLine].length);
            editor.selection = new vscode.Selection(range.start, range.end);
            editor.revealRange(range, vscode.TextEditorRevealType.InCenter);

            // Optional: Show a decoration
            const decorationType = vscode.window.createTextEditorDecorationType({
                backgroundColor: 'rgba(255, 255, 0, 0.3)',
                isWholeLine: true
            });
            editor.setDecorations(decorationType, [range]);

            // Remove decoration after a delay
            setTimeout(() => decorationType.dispose(), 1500);
        } else {
            vscode.window.showInformationMessage(`Could not find source for <${payload.tag}>`);
        }
    }

    public dispose() {
        SynapsePreviewPanel.currentPanel = undefined;

        // Clean up our resources
        this._panel.dispose();

        while (this._disposables.length) {
            const x = this._disposables.pop();
            if (x) {
                x.dispose();
            }
        }
    }

    private _update() {
        const webview = this._panel.webview;
        this._panel.title = "Synapse Preview";
        this._panel.webview.html = this._getHtmlForWebview(webview);
    }

    private _getHtmlForWebview(webview: vscode.Webview) {
        const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', 'dist', 'main.js'));
        const nonce = getNonce();

        return `<!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Synapse Preview</title>
                <script src="https://cdn.tailwindcss.com"></script>
            </head>
            <body>
                <div id="root"></div>
                <script nonce="${nonce}" src="${scriptUri}"></script>
            </body>
            </html>`;
    }
}

function getNonce() {
    let text = '';
    const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    for (let i = 0; i < 32; i++) {
        text += possible.charAt(Math.floor(Math.random() * possible.length));
    }
    return text;
}
