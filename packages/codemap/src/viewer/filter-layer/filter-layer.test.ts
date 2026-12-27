import { expect, it } from "vitest";
import type {
    GraphLayerType,
    GraphNodeType,
} from "../../graph/build-graph/build-graph.type.js";
import { filterLayer } from "./filter-layer.js";

function createNode(
    id: string,
    note: Partial<GraphNodeType> = {},
): GraphNodeType {
    return { id, kind: "file", label: id, group: id.slice(0, 1), ...note };
}

const layer: GraphLayerType = {
    nodes: [
        createNode("a1"),
        createNode("a2", { attention: "missing" }),
        createNode("b1"),
        createNode("b2"),
    ],
    edges: [
        { from: "a1", to: "a2", rel: "imports", count: 1 },
        { from: "a2", to: "b1", rel: "imports", count: 1 },
        { from: "b1", to: "b2", rel: "imports", count: 1 },
    ],
};

it("hides a group and shows it again", () => {
    const all = { hiddenGroups: new Set<string>(), onlyAttention: false };
    expect([
        ...filterLayer(layer, { ...all, hiddenGroups: new Set(["a"]) }),
    ]).toEqual(["b1", "b2"]);
    expect([...filterLayer(layer, all)]).toEqual(["a1", "a2", "b1", "b2"]);
});

it("keeps the node that needs attention and the nodes beside it", () => {
    const filter = { hiddenGroups: new Set<string>(), onlyAttention: true };
    expect([...filterLayer(layer, filter)]).toEqual(["a1", "a2", "b1"]);

    const fine = { nodes: [createNode("a1"), createNode("b2")], edges: [] };
    expect([...filterLayer(fine, filter)]).toEqual(["a1", "b2"]);
});
