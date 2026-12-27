import { startViewer } from "../start-viewer/start-viewer.js";

export { renderLayer } from "../render-layer/render-layer.js";

// The entry of the page's script. Outside a page, as in the tests, it only
// gives its exports.
if (typeof window !== "undefined") {
    startViewer(window);
}
