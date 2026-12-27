/** The page's styles, without the canvas, which `createCanvasStyle` draws. */
export const VIEWER_STYLES: string = `
:root {
    color-scheme: dark;
    --page: #11151a;
    --panel: #181d24;
    --line: #2b323c;
    --text: #e6e9ee;
    --quiet: #a3adba;
    --accent: #6cb6ff;
    font: 14px/1.5 system-ui, sans-serif;
}
* { box-sizing: border-box; }
html, body { height: 100%; margin: 0; }
body {
    display: grid;
    grid-template: auto minmax(0, 1fr) / 280px minmax(0, 1fr) 340px;
    background: var(--page);
    color: var(--text);
}
.top-bar {
    grid-column: 1 / -1;
    display: flex;
    gap: 16px;
    align-items: baseline;
    padding: 12px 16px;
    background: var(--panel);
    border-bottom: 1px solid var(--line);
}
.top-bar h1 { margin: 0; font-size: 16px; font-weight: 600; }
.top-bar p { margin: 0; color: var(--quiet); }
.sidebar { overflow: auto; padding: 16px; background: var(--panel); }
#left-sidebar { border-right: 1px solid var(--line); }
#right-sidebar { border-left: 1px solid var(--line); }
a { color: var(--accent); }
a:focus-visible, button:focus-visible, input:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
}
.quiet { color: var(--quiet); }
.breadcrumb ol {
    display: flex;
    flex-wrap: wrap;
    margin: 0;
    padding: 0;
    list-style: none;
}
.breadcrumb li { overflow-wrap: anywhere; }
.breadcrumb li + li::before { content: "\\203a"; padding: 0 6px; color: var(--quiet); }
.breadcrumb [aria-current] { font-weight: 600; }
.breadcrumb p { margin: 8px 0 0; }
.selection-bar {
    position: absolute;
    z-index: 1;
    transform: translate(-50%, calc(-100% - 10px));
}
.selection-bar a {
    display: block;
    padding: 6px 12px;
    border-radius: 6px;
    background: var(--accent);
    color: #0b1420;
    font-weight: 600;
    text-decoration: none;
    white-space: nowrap;
}
#find form { margin: 20px 0; }
#find form label { display: block; margin-bottom: 4px; color: var(--quiet); }
#find form p { margin: 6px 0; }
#search {
    width: 100%;
    padding: 8px 10px;
    border: 1px solid #5b6675;
    border-radius: 6px;
    background: var(--page);
    color: var(--text);
    font: inherit;
}
#search::placeholder { color: var(--quiet); }
.results { max-height: 40vh; margin: 0; padding: 0; overflow: auto; list-style: none; }
.results li { padding: 6px 0; border-top: 1px solid var(--line); overflow-wrap: anywhere; }
.path { font-size: 12px; }
#find fieldset { margin: 12px 0; padding: 0; border: 0; }
#find legend { margin-bottom: 4px; padding: 0; color: var(--quiet); }
.check { display: flex; gap: 8px; align-items: center; min-height: 28px; cursor: pointer; }
.check span { overflow-wrap: anywhere; }
.check:has(:disabled) { color: var(--quiet); cursor: default; }
.swatch { flex: none; width: 12px; height: 12px; border-radius: 3px; }
.details > * { margin: 0 0 12px; }
.details h2 { margin-bottom: 4px; font-size: 16px; overflow-wrap: anywhere; }
.details h3 { margin: 20px 0 6px; font-size: 13px; color: var(--quiet); }
.details p, .details li, .details td { overflow-wrap: anywhere; }
.details section p { margin: 4px 0 0; }
.details ul { margin: 0; padding-left: 18px; }
.details li + li { margin-top: 4px; }
.details table { width: 100%; border-collapse: collapse; }
.details th, .details td {
    padding: 6px 0;
    border-top: 1px solid var(--line);
    text-align: left;
    vertical-align: top;
}
.details th { width: 38%; padding-right: 8px; font-weight: 600; overflow-wrap: anywhere; }
.details th .quiet { display: block; font-weight: 400; }
.details code { font: 12.5px/1.5 ui-monospace, Consolas, monospace; overflow-wrap: anywhere; }
.chip {
    margin-right: 8px;
    padding: 2px 8px;
    border-radius: 4px;
    background: var(--line);
    color: var(--text);
}
.attention { padding: 8px 12px; border: 1px solid #e0a83a; border-radius: 6px; }
.attention p { margin: 0; }
.button {
    display: inline-block;
    padding: 6px 12px;
    border-radius: 6px;
    background: var(--accent);
    color: #0b1420;
    font-weight: 600;
    text-decoration: none;
}
.quiet-button {
    margin-top: 8px;
    padding: 6px 12px;
    border: 1px solid #5b6675;
    border-radius: 6px;
    background: transparent;
    color: var(--text);
    font: inherit;
    cursor: pointer;
}
.quiet-button:hover { background: var(--line); }
.modal {
    width: min(880px, calc(100vw - 32px));
    max-height: calc(100vh - 64px);
    padding: 0;
    border: 1px solid var(--line);
    border-radius: 10px;
    background: var(--panel);
    color: var(--text);
}
.modal[open] { display: flex; flex-direction: column; }
.modal::backdrop { background: rgb(0 0 0 / 60%); }
.modal header {
    display: flex;
    gap: 16px;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    border-bottom: 1px solid var(--line);
}
.modal header .quiet-button { margin: 0; }
.modal h2 { margin: 0; font-size: 16px; overflow-wrap: anywhere; }
.modal h3 { margin: 20px 0 6px; font-size: 13px; color: var(--quiet); }
.modal-content { overflow: auto; padding: 16px; }
.modal p { margin: 4px 0 8px; }
.modal ul, .modal ol { margin: 0; padding-left: 20px; }
.modal li { margin-bottom: 8px; overflow-wrap: anywhere; }
.modal table { width: 100%; border-collapse: collapse; }
.modal th, .modal td {
    padding: 8px 12px 8px 0;
    border-top: 1px solid var(--line);
    text-align: left;
    vertical-align: top;
    overflow-wrap: anywhere;
}
.modal thead th { border-top: 0; color: var(--quiet); font-weight: 400; overflow-wrap: normal; }
.modal code { font: 12.5px/1.5 ui-monospace, Consolas, monospace; }
.notice { max-width: 420px; margin: 20vh auto 0; padding: 0 16px; }
#canvas { position: relative; min-width: 0; overflow: hidden; }
.node-focus { position: absolute; inset: 0; pointer-events: none; }
.node-focus button {
    position: absolute;
    transform: translate(-50%, -50%);
    padding: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    pointer-events: none;
}
.node-focus button[hidden] { display: none; }
.node-focus button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 5px;
}
`;
