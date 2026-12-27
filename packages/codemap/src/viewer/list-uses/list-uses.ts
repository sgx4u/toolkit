import { MORE_NODE_ID_PREFIX } from "../../constants/graph.constants.js";
import type {
    GraphEdgeType,
    GraphNodeKindType,
    GraphNodeType,
    GraphType,
} from "../../graph/build-graph/build-graph.type.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import type { MemberType } from "../index-members/index-members.type.js";
import type { UsesType, UseType } from "./list-uses.type.js";

/**
 * The kinds that are not declarations: a node of one of them is read from the
 * layer it is a member of.
 */
const CONTAINER_KINDS: ReadonlySet<GraphNodeKindType> = new Set([
    "project",
    "package",
    "folder",
    "file",
    "route",
    "more",
]);

/** Lists what a node uses and what uses it. */
export function listUses(options: {
    graph: GraphType;
    members: ReadonlyMap<string, MemberType>;
    id: string;
}): UsesType {
    const { graph, members, id } = options;
    const uses = new Map<string, UseType>();
    const usedBy = new Map<string, UseType>();
    const kind =
        members.get(id)?.node.kind ??
        graph.layers[id]?.nodes.find((node) => node.id === id)?.kind;
    const isDeclaration = kind !== undefined && !CONTAINER_KINDS.has(kind);
    let layerId = isDeclaration ? id : (members.get(id)?.layer ?? "");

    // A layer too large to draw has the rest of its edges in its `+N more` layers.
    for (
        let layer = graph.layers[layerId];
        layer !== undefined;
        layerId = `${MORE_NODE_ID_PREFIX}${layerId}`,
            layer = graph.layers[layerId]
    ) {
        const names = new Map(layer.nodes.map((node) => [node.id, node]));
        for (const edge of layer.edges) {
            const [list, otherId] =
                edge.from === id ? [uses, edge.to] : [usedBy, edge.from];
            const other = members.get(otherId)?.node ?? names.get(otherId);
            if (
                (edge.from === id || edge.to === id) &&
                edge.rel !== "contains" &&
                other !== undefined &&
                other.kind !== "more" &&
                !list.has(otherId)
            ) {
                list.set(otherId, toUse(other, edge));
            }
        }
    }

    return { uses: sortUses(uses), usedBy: sortUses(usedBy) };
}

/** One line of the list: a node, and how it is linked. */
function toUse(node: GraphNodeType, edge: GraphEdgeType): UseType {
    return {
        id: node.id,
        kind: node.kind,
        label: node.label,
        ...(node.summary === undefined ? {} : { summary: node.summary }),
        rel: edge.rel,
    };
}

/** Sorts by label, then by id. */
function sortUses(uses: ReadonlyMap<string, UseType>): UseType[] {
    return [...uses.values()].sort(
        (left, right) =>
            compareCodeUnits(left.label, right.label) ||
            compareCodeUnits(left.id, right.id),
    );
}
