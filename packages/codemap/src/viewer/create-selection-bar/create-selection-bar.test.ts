// @vitest-environment happy-dom
import cytoscape from "cytoscape";
import type { Core } from "cytoscape";
import { beforeEach, expect, it, vi } from "vitest";
import { createSelectionBar } from "./create-selection-bar.js";

const open = vi.fn<(address: string) => void>();
let core: Core;

beforeEach(() => {
    open.mockClear();
    document.body.replaceChildren();
    core = cytoscape({
        headless: true,
        styleEnabled: true,
        style: [{ selector: "node", style: { width: 20, height: 10 } }],
        elements: [
            { data: { id: "folder" }, position: { x: 100, y: 50 } },
            { data: { id: "leaf" } },
        ],
    });
    createSelectionBar({
        core,
        container: document.body,
        findAddress: (id) => (id === "folder" ? "#folder" : undefined),
        open,
    });
});

function readBar(): HTMLElement | null {
    return document.querySelector(".selection-bar");
}

it("shows a link over the selected node, follows the canvas, and goes with the selection", () => {
    core.getElementById("folder").select();
    expect(readBar()?.querySelector("a")?.getAttribute("href")).toBe("#folder");

    const { left, top } = readBar()?.style ?? {};
    core.panBy({ x: 30, y: 40 });
    expect(parseFloat(readBar()?.style.left ?? "")).toBeCloseTo(
        parseFloat(left ?? "") + 30,
    );
    expect(parseFloat(readBar()?.style.top ?? "")).toBeCloseTo(
        parseFloat(top ?? "") + 40,
    );

    core.getElementById("folder").unselect();
    expect(readBar()).toBeNull();
});

it("shows no bar for a leaf, and opens a node on a double click only when it leads somewhere", () => {
    core.getElementById("leaf").select();
    expect(readBar()).toBeNull();

    core.getElementById("leaf").emit("dbltap");
    expect(open).not.toHaveBeenCalled();

    core.getElementById("folder").emit("dbltap");
    expect(open).toHaveBeenCalledExactlyOnceWith("#folder");
});
