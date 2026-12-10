import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import type { EdgeFactType } from "../extract-file-facts/extract-file-facts.type.js";

/**
 * Sorts edges by `from`, then `rel`, then `to`, and merges duplicates, so a
 * facts file lists the same edges in the same order on every run.
 *
 * Two edges are duplicates when `from`, `rel` and `to` match. A merged
 * import or re-export edge is `typeOnly` only when every duplicate was,
 * since one value import makes the link real at run time.
 *
 * @param edges - Edges in any order, with duplicates.
 * @returns New edges, sorted and unique. The input is not changed.
 */
export function sortEdges(edges: readonly EdgeFactType[]): EdgeFactType[] {
    const merged = new Map<string, EdgeFactType>();
    for (const edge of edges) {
        const key = [edge.from, edge.rel, edge.to].join("\u0000");
        const existing = merged.get(key);
        if (existing === undefined) {
            merged.set(key, { ...edge });
        } else if (edge.typeOnly !== true) {
            delete existing.typeOnly;
        }
    }
    return [...merged.entries()]
        .sort(([left], [right]) => compareCodeUnits(left, right))
        .map(([, edge]) => edge);
}
