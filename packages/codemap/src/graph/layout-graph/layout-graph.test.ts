import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { listImportedPackages } from "../../../test/list-imported-packages.js";
import { loadConfig } from "../../config/load-config/load-config.js";
import { extractProjectFacts } from "../../extract/extract-project-facts/extract-project-facts.js";
import { buildGraph } from "../build-graph/build-graph.js";
import type {
    GraphEdgeType,
    GraphType,
} from "../build-graph/build-graph.type.js";
import { layoutGraph } from "./layout-graph.js";
import type { PositionedNodeType } from "./layout-graph.type.js";

async function buildShelfGraph(): Promise<GraphType> {
    const config = await loadConfig({
        cwd: path.join(import.meta.dirname, "../../../test/fixtures/shelf"),
    });
    return buildGraph({
        config,
        facts: extractProjectFacts(config),
        notes: [],
    });
}

/** One layer of linked nodes: each points at a few others, the same way on every run. */
function createLayer(count: number): GraphType {
    const edges = Array.from({ length: count * 2 }, (_, index) => ({
        from: `n${index % count}`,
        to: `n${(index * index + 7) % count}`,
        rel: "imports",
        count: 1,
    })) satisfies GraphEdgeType[];
    return {
        project: { name: "demo", root: "project:root" },
        layers: {
            "project:root": {
                nodes: Array.from({ length: count }, (_, index) => ({
                    id: `n${index}`,
                    kind: "file",
                    label: `n${index}`,
                    group: "demo",
                })),
                edges: edges.filter(({ from, to }) => from !== to),
            },
        },
    };
}

function expectReadable(nodes: readonly PositionedNodeType[]): void {
    for (const [index, right] of nodes.entries()) {
        expect(Number.isInteger(right.x) && Number.isInteger(right.y)).toBe(
            true,
        );

        for (const left of nodes.slice(0, index)) {
            const isApart =
                Math.abs(left.x - right.x) >= 210 ||
                Math.abs(left.y - right.y) >= 76;
            expect(isApart, `${left.id} and ${right.id}`).toBe(true);
        }
    }
}

describe("layoutGraph", () => {
    it("gives every node of Shelf a whole, free place, the same twice", async () => {
        const graph = await buildShelfGraph();
        const positioned = layoutGraph(graph);
        expect(Object.keys(positioned.layers)).toEqual(
            Object.keys(graph.layers),
        );

        for (const { nodes } of Object.values(positioned.layers)) {
            expect(nodes.length).toBeGreaterThan(0);

            expectReadable(nodes);
        }
        expect(layoutGraph(graph)).toEqual(positioned);
    });

    it("keeps the rest of the graph, and centres a layer on zero", () => {
        const graph = createLayer(1);
        expect(layoutGraph(graph)).toEqual({
            ...graph,
            layers: {
                "project:root": {
                    nodes: [
                        {
                            id: "n0",
                            kind: "file",
                            label: "n0",
                            group: "demo",
                            x: 0,
                            y: 0,
                        },
                    ],
                    edges: [],
                },
            },
        });
        expect(layoutGraph(createLayer(0)).layers["project:root"]).toEqual({
            nodes: [],
            edges: [],
        });
    });

    it("lays out 300 linked nodes in under 10 seconds, and more than 300", () => {
        const start = performance.now();
        const { layers } = layoutGraph(createLayer(300));
        const duration = performance.now() - start;
        expect(duration).toBeLessThan(10_000);

        expectReadable(layers["project:root"]?.nodes ?? []);
        expectReadable(
            layoutGraph(createLayer(400)).layers["project:root"]?.nodes ?? [],
        );
    });

    it("is the only graph code that loads Cytoscape, and check does not", async () => {
        const listFrom = (file: string): Promise<string[]> =>
            listImportedPackages(fileURLToPath(new URL(file, import.meta.url)));
        expect(await listFrom("layout-graph.ts")).toContain("cytoscape");
        expect(
            await listFrom("../../cli/check-command/check-command.ts"),
        ).toEqual(expect.not.arrayContaining(["cytoscape"]));
        expect(await listFrom("../build-graph/build-graph.ts")).toEqual([]);
    });
});
