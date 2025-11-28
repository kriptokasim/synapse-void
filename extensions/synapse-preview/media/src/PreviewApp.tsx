import React, { useState, useEffect, useRef } from 'react';
import { RefreshCw, Crosshair } from 'lucide-react';

// Declare vscode API
declare global {
    interface Window {
        acquireVsCodeApi: () => any;
    }
}

const vscode = window.acquireVsCodeApi();

export const PreviewApp = () => {
    const [url, setUrl] = useState('http://localhost:8000');
    const [iframeKey, setIframeKey] = useState(0);
    const [isInspectorActive, setIsInspectorActive] = useState(false);
    const iframeRef = useRef<HTMLIFrameElement>(null);

    useEffect(() => {
        // Listen for messages from extension
        const handler = (event: MessageEvent) => {
            const message = event.data;
            switch (message.type) {
                case 'TOGGLE_INSPECTOR':
                    toggleInspector(message.active);
                    break;
            }
        };
        window.addEventListener('message', handler);
        return () => window.removeEventListener('message', handler);
    }, []);

    const toggleInspector = (active?: boolean) => {
        const newState = active !== undefined ? active : !isInspectorActive;
        setIsInspectorActive(newState);

        // Send message to iframe
        if (iframeRef.current?.contentWindow) {
            iframeRef.current.contentWindow.postMessage({
                type: 'TOGGLE_INSPECTOR',
                active: newState
            }, '*');
        }
    };

    const handleIframeLoad = () => {
        console.log('Iframe loaded');
        // Inject inspector script if needed, or rely on it being there if we control the dev server
        // For now, we'll inject it via postMessage or assume the app has it?
        // Actually, Synapse injected it via script tag manipulation in the host. 
        // In a sandboxed iframe, we might need to inject it via srcdoc or proxy, 
        // BUT for localhost preview, we can't easily inject into cross-origin unless we use a proxy.
        // 
        // Strategy: We will try to inject the script if same-origin, or just assume for now 
        // that we are previewing a local app that might not have it.
        // 
        // Wait! Synapse App.tsx injected it:
        // const script = doc.createElement('script'); script.text = INSPECTOR_SCRIPT;
        // This only works if we have access to contentDocument (same origin).
        // VS Code webviews have strict CSP.

        // For this prototype, we will assume we can access it or we will just implement the UI shell first.
        if (iframeRef.current?.contentDocument) {
            const doc = iframeRef.current.contentDocument;
            const script = doc.createElement('script');
            script.textContent = `
        (function() {
            window.addEventListener('message', (e) => {
                if (e.data.type === 'TOGGLE_INSPECTOR') {
                    console.log('Inspector toggled:', e.data.active);
                    // Simple highlight for demo
                    document.body.style.cursor = e.data.active ? 'crosshair' : 'default';
                    if (e.data.active) {
                        document.body.addEventListener('click', (ev) => {
                            ev.preventDefault();
                            ev.stopPropagation();
                            window.parent.postMessage({
                                type: 'ELEMENT_CLICKED',
                                payload: {
                                    tag: ev.target.tagName.toLowerCase(),
                                    text: ev.target.innerText.substring(0, 50)
                                }
                            }, '*');
                        }, { capture: true, once: true });
                    }
                }
            });
        })();
        `;
            doc.body.appendChild(script);
        }
    };

    return (
        <div className="flex flex-col h-screen bg-white">
            <div className="h-10 border-b flex items-center px-4 gap-4 bg-gray-50">
                <button
                    onClick={() => toggleInspector()}
                    className={`p-1.5 rounded ${isInspectorActive ? 'bg-blue-100 text-blue-600' : 'text-gray-600 hover:bg-gray-200'}`}
                >
                    <Crosshair size={16} />
                </button>
                <input
                    className="flex-1 px-2 py-1 text-sm border rounded"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                />
                <button
                    onClick={() => setIframeKey(k => k + 1)}
                    className="p-1.5 text-gray-600 hover:bg-gray-200 rounded"
                >
                    <RefreshCw size={16} />
                </button>
            </div>
            <div className="flex-1 relative">
                <iframe
                    ref={iframeRef}
                    key={iframeKey}
                    src={url}
                    className="w-full h-full border-none"
                    onLoad={handleIframeLoad}
                />
                {isInspectorActive && (
                    <div className="absolute top-4 right-4 bg-black/75 text-white px-3 py-1 rounded text-xs pointer-events-none">
                        Inspector Active
                    </div>
                )}
            </div>
        </div>
    );
};
