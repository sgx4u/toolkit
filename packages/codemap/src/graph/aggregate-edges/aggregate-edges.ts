import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import type { GraphEdgeType } from "../build-graph/build-graph.type.js";

/**
 * Joins the edges of one relation between the same two nodes into one, and adds
 * up their counts.
 */
export function aggregateEdges(
    edges: readonly GraphEdgeType[],
): GraphEdgeType[] {
    const joined = new Map<string, GraphEdgeType>();
    for (const { from, to, rel, count } of edges) {
        if (from === to) {
            continue;
        }

        const key = JSON.stringify([from, to, rel]);
        const total = (joined.get(key)?.count ?? 0) + count;
        joined.set(key, { from, to, rel, count: total });
    }

    return [...joined.values()].sort(
        (left, right) =>
            compareCodeUnits(left.from, right.from) ||
            compareCodeUnits(left.to, right.to) ||
            compareCodeUnits(left.rel, right.rel),
    );
}
