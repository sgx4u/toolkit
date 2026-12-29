import type { GraphLayerType } from "../../graph/build-graph/build-graph.type.js";
import type { LayerFilterType } from "./filter-layer.type.js";

/** Chooses the nodes of a layer that stay visible. */
export function filterLayer(
    layer: GraphLayerType,
    { hiddenGroups, onlyAttention }: LayerFilterType,
): Set<string> {
    const attention = new Set(
        layer.nodes
            .filter((node) => node.attention !== undefined)
            .map((node) => node.id),
    );

    const near = new Set(attention);
    for (const { from, to } of layer.edges) {
        if (attention.has(from)) {
            near.add(to);
        }
        if (attention.has(to)) {
            near.add(from);
        }
    }

    const isNarrowed = onlyAttention && attention.size > 0;

    return new Set(
        layer.nodes
            .filter(
                ({ id, group }) =>
                    !hiddenGroups.has(group) && (!isNarrowed || near.has(id)),
            )
            .map((node) => node.id),
    );
}
