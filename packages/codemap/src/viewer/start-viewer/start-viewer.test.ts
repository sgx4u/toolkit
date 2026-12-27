// @vitest-environment happy-dom
import type { Core } from "cytoscape";
import { beforeEach, expect, it, vi } from "vitest";
import type { PositionedGraphType } from "../../graph/layout-graph/layout-graph.type.js";
import { GROUP_COLOURS } from "../assign-group-colours/assign-group-colours.js";
import { renderLayer } from "../render-layer/render-layer.js";
import { startViewer } from "./start-viewer.js";

// happy-dom has no canvas, so the layers are built without drawing them.
vi.mock("../render-layer/render-layer.js", async (importOriginal) => {
    const original =
        await importOriginal<
            typeof import("../render-layer/render-layer.js")
        >();
    return {
        renderLayer: vi.fn(
            (
                _container: unknown,
                ...rest: [
                    Parameters<typeof renderLayer>[1],
                    Parameters<typeof renderLayer>[2],
                ]
            ) => original.renderLayer(undefined, ...rest),
        ),
    };
});

const position = { x: 0, y: 0 };
const graph: PositionedGraphType = {
    project: { name: "shelf", root: "project:root" },
    layers: {
        "project:root": {
            nodes: [
                {
                    id: "pkg:web",
                    kind: "package",
                    label: "web",
                    group: "web",
                    ...position,
                },
                {
                    id: "pkg:api",
                    kind: "package",
                    label: "api",
                    group: "api",
                    ...position,
                },
            ],
            edges: [
                { from: "pkg:web", to: "pkg:api", rel: "imports", count: 1 },
            ],
        },
        "pkg:web": {
            nodes: [
                {
                    id: "src/a.ts",
                    kind: "file",
                    label: "a.ts",
                    group: "api",
                    ...position,
                },
            ],
            edges: [],
        },
    },
};

function readCore(): Core {
    return vi.mocked(renderLayer).mock.results.at(-1)?.value as Core;
}

async function goTo(hash: string): Promise<void> {
    location.hash = hash;
    window.dispatchEvent(new Event("hashchange"));
    await Promise.resolve();
}

beforeEach(() => {
    vi.mocked(renderLayer).mockClear();
    location.hash = "";
    document.body.innerHTML = `<div id="breadcrumb"></div><div id="find"></div><main id="canvas"></main><aside id="right-sidebar"></aside><script type="application/json" id="graph-data">${JSON.stringify(graph)}</script>`;
});

it("draws the first layer, with colours shared by every layer", () => {
    startViewer(window);
    expect(renderLayer).toHaveBeenCalledWith(
        document.getElementById("canvas"),
        graph.layers["project:root"],
        new Map([
            ["api", GROUP_COLOURS[0]],
            ["web", GROUP_COLOURS[1]],
        ]),
    );
});

it("opens a layer on a double click and follows the address up again", async () => {
    startViewer(window);
    const first = readCore();
    first.getElementById("pkg:web").emit("dbltap");
    expect(location.hash).toBe("#pkg:web");

    await goTo("#pkg:web");
    expect(first.destroyed()).toBe(true);
    expect(
        readCore()
            .nodes()
            .map((node) => node.id()),
    ).toEqual(["src/a.ts"]);
    expect(document.getElementById("breadcrumb")?.textContent).toBe("shelfweb");

    await goTo("#project:root");
    expect(
        readCore()
            .nodes()
            .map((node) => node.id()),
    ).toEqual(["pkg:web", "pkg:api"]);
});

it("shows the details of the selected node and keeps it in the address", () => {
    startViewer(window);
    const details = document.getElementById("right-sidebar");
    expect(details?.textContent).toBe("Select a node to see what it does.");

    readCore().getElementById("pkg:web").select();
    expect(details?.querySelector("h2")?.textContent).toBe("web");
    expect(location.hash).toBe("#project:root&node=pkg:web");
});

it("selects the node of a link, in this layer or in the one it belongs to", async () => {
    startViewer(window);
    await goTo("#project:root&node=pkg:web");
    const core = readCore();
    const readSelected = (): string[] =>
        readCore()
            .$("node:selected")
            .map((node) => node.id());
    const details = document.getElementById("right-sidebar");
    const link = [...(details?.querySelectorAll("li a") ?? [])][0];

    expect(link?.textContent).toBe("api");

    await goTo(link?.getAttribute("href") ?? "");
    expect(readSelected()).toEqual(["pkg:api"]);
    expect(readCore()).toBe(core);

    await goTo("#pkg:web&node=src/a.ts");
    expect(readSelected()).toEqual(["src/a.ts"]);
    expect(details?.querySelector("h2")?.textContent).toBe("a.ts");

    await goTo("#pkg:web");
    expect(readSelected()).toEqual([]);
    expect(details?.querySelector("h2")?.textContent).toBe("web");
});

it("shows a message and a way back for an address the map does not have", async () => {
    startViewer(window);
    await goTo("#dir:gone<b>");
    const canvas = document.getElementById("canvas");
    expect(canvas?.textContent).toContain("no place called “dir:gone<b>”");
    expect(canvas?.querySelector("a")?.getAttribute("href")).toBe(
        "#project:root",
    );
    expect(canvas?.querySelector("b")).toBeNull();
});

it("hides a group on the canvas, and shows it again for a link to a hidden node", async () => {
    startViewer(window);
    const core = readCore();
    const box = [
        ...document.querySelectorAll<HTMLInputElement>("fieldset input"),
    ][0];
    core.getElementById("pkg:api").select();
    box?.click();
    const readHidden = (): string[] =>
        core.$("node.hidden").map((node) => node.id());

    expect(readHidden()).toEqual(["pkg:api"]);
    expect(location.hash).toBe("#project:root");

    await goTo("#project:root&node=pkg:api");
    expect(readHidden()).toEqual([]);
    expect(core.getElementById("pkg:api").selected()).toBe(true);
});

it("says which element a broken page lacks", () => {
    document.getElementById("canvas")?.remove();
    expect(() => {
        startViewer(window);
    }).toThrow('The page has no element with the id "canvas".');
});
