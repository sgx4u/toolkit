import { inject, vi } from "vitest";

// The script lies beside the built code, not beside the source the tests run.
vi.mock("../src/viewer-html/read-viewer-script/read-viewer-script.js", () => ({
    readViewerScript: () => Promise.resolve(inject("viewerScript")),
}));
