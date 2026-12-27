import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { buildShelfGraph } from "../../../test/shelf-graph.js";
import { listImportedPackages } from "../../../test/list-imported-packages.js";
import { renderLayer } from "./render-layer.js";

it("draws every node and edge of a Shelf layer at its stored position", async () => {
    const { layers, project } = await buildShelfGraph();
    for (const id of [project.root, "dir:src", "dir:src/bookmarks"]) {
        const layer = layers[id];
        if (layer === undefined) {
            throw new Error(`no layer ${id}`);
        }
        const core = renderLayer(undefined, layer);

        expect(core.nodes().length).toBe(layer.nodes.length);
        expect(core.edges().length).toBe(layer.edges.length);

        for (const { id: nodeId, x, y } of layer.nodes) {
            expect(core.getElementById(nodeId).position()).toEqual({ x, y });
        }
        core.destroy();
    }
});

it("is the only library the page uses: Cytoscape, without fcose", async () => {
    expect(
        await listImportedPackages(
            path.join(
                fileURLToPath(new URL("../viewer-main/", import.meta.url)),
                "viewer-main.ts",
            ),
        ),
    ).toEqual(["cytoscape"]);
});
