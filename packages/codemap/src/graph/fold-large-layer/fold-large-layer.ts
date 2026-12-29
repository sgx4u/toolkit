import { MORE_NODE_ID_PREFIX } from "../../constants/graph.constants.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { aggregateEdges } from "../aggregate-edges/aggregate-edges.js";
import type {
    GraphLayerType,
    GraphNodeType,
} from "../build-graph/build-graph.type.js";

/**
 * Keeps a layer within the limit by folding what does not fit into one `+N
 * more` node, which opens a layer of its own.
 */
export function foldLargeLayer(options: {
    id: string;
    layer: GraphLayerType;
    maximumNodes: number;
    sizes: ReadonlyMap<string, number>;
}): Map<string, GraphLayerType> {
    const { id, layer, maximumNodes, sizes } = options;
    const counted = layer.nodes.filter((node) => node.ghost !== true);
    if (counted.length <= maximumNodes) {
        return new Map([[id, layer]]);
    }

    const ghosts = layer.nodes.filter((node) => node.ghost === true);
    const openers = layer.nodes.filter((node) => node.opener === true);
    const ranked = rankNodes(layer, sizes);

    // One place is for the `+N more` node. At least one member stays, so every fold is smaller than the last.
    const keptCount = Math.max(1, maximumNodes - openers.length - 1);
    const folded = ranked.slice(keptCount);
    if (folded.length === 0) {
        return new Map([[id, layer]]);
    }

    const foldedIds = new Set(folded.map((node) => node.id));
    const moreId = `${MORE_NODE_ID_PREFIX}${id}`;
    const moreNode: GraphNodeType = {
        id: moreId,
        kind: "more",
        label: `+${folded.length} more`,
        group: "more",
    };
    // Marked, so the page's count and filter do not lose what is folded away.
    const attention = folded.find((node) => node.attention !== undefined);
    if (attention?.attention !== undefined) {
        moreNode.attention = attention.attention;
    }

    const toKept = (nodeId: string): string =>
        foldedIds.has(nodeId) ? moreId : nodeId;

    const kept: GraphLayerType = {
        nodes: sortNodes([
            ...openers,
            ...ranked.slice(0, keptCount),
            moreNode,
            ...ghosts,
        ]),
        edges: aggregateEdges(
            layer.edges.map((edge) => ({
                ...edge,
                from: toKept(edge.from),
                to: toKept(edge.to),
            })),
        ),
    };
    const inside = buildFoldedLayer({ layer, openers, folded, foldedIds });

    return new Map([
        [id, kept],
        ...foldLargeLayer({ id: moreId, layer: inside, maximumNodes, sizes }),
    ]);
}

/** Every member, in the order they are kept. */
function rankNodes(
    layer: GraphLayerType,
    sizes: ReadonlyMap<string, number>,
): GraphNodeType[] {
    const edgeCounts = new Map<string, number>();
    for (const { from, to, count } of layer.edges) {
        edgeCounts.set(from, (edgeCounts.get(from) ?? 0) + count);
        edgeCounts.set(to, (edgeCounts.get(to) ?? 0) + count);
    }

    const countOf = (
        counts: ReadonlyMap<string, number>,
        node: GraphNodeType,
    ): number => counts.get(node.id) ?? 0;

    return layer.nodes
        .filter((node) => node.opener !== true && node.ghost !== true)
        .sort(
            (left, right) =>
                countOf(sizes, right) - countOf(sizes, left) ||
                countOf(edgeCounts, right) - countOf(edgeCounts, left) ||
                compareCodeUnits(left.id, right.id),
        );
}

/**
 * The layer of the folded members: their lines, and every node at the other end
 * of one as a ghost.
 */
function buildFoldedLayer(options: {
    layer: GraphLayerType;
    openers: readonly GraphNodeType[];
    folded: readonly GraphNodeType[];
    foldedIds: ReadonlySet<string>;
}): GraphLayerType {
    const { layer, openers, folded, foldedIds } = options;
    const edges = layer.edges.filter(
        ({ from, to }) => foldedIds.has(from) || foldedIds.has(to),
    );
    const insideIds = new Set([
        ...foldedIds,
        ...openers.map((node) => node.id),
    ]);
    const outsideIds = new Set(
        edges
            .flatMap(({ from, to }) => [from, to])
            .filter((nodeId) => !insideIds.has(nodeId)),
    );
    const ghosts = layer.nodes
        .filter((node) => outsideIds.has(node.id))
        .map(toGhost);

    return { nodes: sortNodes([...openers, ...folded, ...ghosts]), edges };
}

/** A node as seen from another layer: its name, kind and group. */
function toGhost(node: GraphNodeType): GraphNodeType {
    const { id, kind, label, group } = node;

    return { id, kind, label, group, ghost: true };
}

/** Sorts nodes by id, in place. */
function sortNodes(nodes: GraphNodeType[]): GraphNodeType[] {
    return nodes.sort((left, right) => compareCodeUnits(left.id, right.id));
}
