import { describe, expect, it } from "vitest";
import type { GraphNodeType } from "../build-graph/build-graph.type.js";
import { MINIMUM_NODES_PER_LAYER } from "../../config/config-schema/config-schema.js";
import { foldLargeLayer } from "./fold-large-layer.js";

function createNode(
    id: string,
    fields: Partial<GraphNodeType> = {},
): GraphNodeType {
    return { id, kind: "file", label: id, group: "g", ...fields };
}

describe("foldLargeLayer", () => {
    it("leaves a layer at the limit alone", () => {
        const layer = {
            nodes: ["a", "b"].map((id) => createNode(id)),
            edges: [],
        };
        expect(
            foldLargeLayer({
                id: "x",
                layer,
                maximumNodes: 2,
                sizes: new Map(),
            }),
        ).toEqual(new Map([["x", layer]]));
    });

    it("marks the +N more node when a folded node needs attention", () => {
        const layers = foldLargeLayer({
            id: "x",
            layer: {
                nodes: [
                    createNode("a"),
                    createNode("b"),
                    createNode("c", { attention: "stale" }),
                ],
                edges: [],
            },
            maximumNodes: 2,
            sizes: new Map(),
        });

        expect(layers.get("x")?.nodes).toContainEqual(
            expect.objectContaining({ id: "more:x", attention: "stale" }),
        );
    });

    it("folds the smallest members and points their edges at the new node", () => {
        const layers = foldLargeLayer({
            id: "dir:x",
            layer: {
                nodes: ["a", "b", "c", "d"].map((id) => createNode(id)),
                edges: [
                    { from: "a", to: "b", rel: "imports", count: 1 },
                    { from: "a", to: "d", rel: "imports", count: 2 },
                    { from: "b", to: "d", rel: "imports", count: 1 },
                    { from: "c", to: "b", rel: "imports", count: 1 },
                ],
            },
            maximumNodes: 3,
            sizes: new Map([
                ["c", 9],
                ["a", 4],
                ["b", 1],
            ]),
        });

        expect([...layers.keys()]).toEqual(["dir:x", "more:dir:x"]);
        expect(layers.get("dir:x")).toEqual({
            nodes: [
                createNode("a"),
                createNode("c"),
                {
                    id: "more:dir:x",
                    kind: "more",
                    label: "+2 more",
                    group: "more",
                },
            ],
            edges: [
                { from: "a", to: "more:dir:x", rel: "imports", count: 3 },
                { from: "c", to: "more:dir:x", rel: "imports", count: 1 },
            ],
        });
        expect(layers.get("more:dir:x")).toEqual({
            nodes: [
                createNode("a", { ghost: true }),
                createNode("b"),
                createNode("c", { ghost: true }),
                createNode("d"),
            ],
            edges: [
                { from: "a", to: "b", rel: "imports", count: 1 },
                { from: "a", to: "d", rel: "imports", count: 2 },
                { from: "b", to: "d", rel: "imports", count: 1 },
                { from: "c", to: "b", rel: "imports", count: 1 },
            ],
        });
    });

    it("keeps the opener in every layer, folds again, and leaves ghosts out of the count", () => {
        const members = ["m1", "m2", "m3", "m4", "m5"].map((id) =>
            createNode(id),
        );
        const ghosts = ["g1", "g2", "g3", "g4"].map((id) =>
            createNode(id, { ghost: true }),
        );
        const layers = foldLargeLayer({
            id: "f",
            layer: {
                nodes: [
                    createNode("f", { opener: true }),
                    ...members,
                    ...ghosts,
                ],
                edges: [
                    { from: "g3", to: "f", rel: "calls", count: 5 },
                    { from: "f", to: "m1", rel: "calls", count: 1 },
                    { from: "g1", to: "m2", rel: "calls", count: 1 },
                    { from: "m5", to: "m4", rel: "calls", count: 1 },
                ],
            },
            maximumNodes: 3,
            sizes: new Map([["m5", 2]]),
        });

        expect(
            [...layers].map(([id, { nodes }]) => [
                id,
                nodes.map((node) => node.id),
            ]),
        ).toEqual([
            ["f", ["f", "g1", "g2", "g3", "g4", "m5", "more:f"]],
            ["more:f", ["f", "g1", "m1", "m5", "more:more:f"]],
            ["more:more:f", ["f", "g1", "m2", "m5", "more:more:more:f"]],
            ["more:more:more:f", ["f", "m3", "m4", "m5"]],
        ]);
        expect(layers.get("more:more:more:f")?.edges).toEqual([
            { from: "m5", to: "m4", rel: "calls", count: 1 },
        ]);
    });

    it("keeps every line of a folded node, with the nodes outside as ghosts", () => {
        const layers = foldLargeLayer({
            id: "x",
            layer: {
                nodes: [
                    createNode("kept"),
                    createNode("far", { ghost: true }),
                    createNode("a"),
                    createNode("b"),
                    createNode("c"),
                ],
                edges: [
                    { from: "kept", to: "a", rel: "imports", count: 1 },
                    { from: "far", to: "a", rel: "imports", count: 1 },
                    { from: "far", to: "kept", rel: "imports", count: 1 },
                    { from: "b", to: "c", rel: "imports", count: 1 },
                ],
            },
            maximumNodes: 3,
            sizes: new Map([
                ["kept", 3],
                ["b", 2],
            ]),
        });

        expect(layers.get("more:x")).toEqual({
            nodes: [
                createNode("a"),
                createNode("b", { ghost: true }),
                createNode("c"),
                createNode("far", { ghost: true }),
                createNode("kept", { ghost: true }),
            ],
            edges: [
                { from: "kept", to: "a", rel: "imports", count: 1 },
                { from: "far", to: "a", rel: "imports", count: 1 },
                { from: "b", to: "c", rel: "imports", count: 1 },
            ],
        });
        expect(layers.get("x")?.nodes.map((node) => node.id)).toEqual([
            "b",
            "far",
            "kept",
            "more:x",
        ]);
    });

    it("holds the limit of 3 for every layer, with or without an opener", () => {
        for (const hasOpener of [false, true]) {
            for (let count = 1; count <= 12; count += 1) {
                const members = Array.from({ length: count }, (_, index) =>
                    createNode(`m${String(index).padStart(2, "0")}`),
                );
                const nodes = [
                    ...(hasOpener ? [createNode("o", { opener: true })] : []),
                    ...members,
                    createNode("g", { ghost: true }),
                ];
                const layers = foldLargeLayer({
                    id: "x",
                    layer: {
                        nodes,
                        edges: members.map(({ id }) => ({
                            from: "g",
                            to: id,
                            rel: "calls" as const,
                            count: 1,
                        })),
                    },
                    maximumNodes: MINIMUM_NODES_PER_LAYER,
                    sizes: new Map(),
                });

                for (const [id, { nodes: shown }] of layers) {
                    expect(
                        shown.filter((node) => !node.ghost).length,
                        `${id} with ${count} members`,
                    ).toBeLessThanOrEqual(MINIMUM_NODES_PER_LAYER);
                }
                expect(
                    [...layers.values()]
                        .flatMap(({ nodes: shown }) => shown)
                        .filter((node) => /^m\d+$/.test(node.id))
                        .filter((node) => !node.ghost && !node.opener),
                ).toHaveLength(count);
            }
        }
    });

    it("cannot hold a limit of 2 next to an opener", () => {
        const layers = foldLargeLayer({
            id: "x",
            layer: {
                nodes: [
                    createNode("o", { opener: true }),
                    createNode("a"),
                    createNode("b"),
                ],
                edges: [],
            },
            maximumNodes: 2,
            sizes: new Map(),
        });

        expect(layers.get("x")?.nodes).toHaveLength(3);
    });
});
