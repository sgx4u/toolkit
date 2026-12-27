import { createContext, runInContext } from "node:vm";
import type { Core } from "cytoscape";
import { expect, inject, it } from "vitest";
import type { PositionedLayerType } from "../../graph/layout-graph/layout-graph.type.js";

const layer: PositionedLayerType = {
    nodes: [
        { id: "a", kind: "file", label: "a", group: "src", x: 10, y: -20 },
        { id: "b", kind: "file", label: "b", group: "src", x: 300, y: 5 },
    ],
    edges: [{ from: "a", to: "b", rel: "imports", count: 2 }],
};

it("bundles one script that exposes renderLayer and holds no layout to run", () => {
    const script = inject("viewerScript");
    expect(script).not.toMatch(/fcose|cose-base|layout-base/u);
    expect(script).not.toMatch(/\brequire\(|^import\b/mu);

    const page = createContext({ setTimeout, clearTimeout, performance });
    runInContext(script, page);
    const { renderLayer } = runInContext("codemapViewer", page) as {
        renderLayer: (container: undefined, layer: PositionedLayerType) => Core;
    };
    const core = renderLayer(undefined, layer);

    expect([core.nodes().length, core.edges().length]).toEqual([2, 1]);
    expect(core.getElementById("b").position()).toMatchObject({ x: 300, y: 5 });

    core.destroy();
});
