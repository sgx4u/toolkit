import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import type { EdgeFactType } from "../extract-file-facts/extract-file-facts.type.js";

/**
 * Sorts edges by `from`, then `rel`, then `to`, and merges duplicates, so a
 * facts file lists the same edges in the same order on every run.
 */
export function sortEdges(edges: readonly EdgeFactType[]): EdgeFactType[] {
    const merged = new Map<string, EdgeFactType>();
    for (const edge of edges) {
        const key = [edge.from, edge.rel, edge.to].join("\u0000");
        const existing = merged.get(key);
        if (existing === undefined) {
            merged.set(key, { ...edge });
        } else {
            mergeImportFlags(existing, edge);
        }
    }

    return [...merged.entries()]
        .sort(([left], [right]) => compareCodeUnits(left, right))
        .map(([, edge]) => edge);
}

/**
 * Keeps `typeOnly` when both edges are type-only, and `dynamic` when one is
 * dynamic and neither is a static import of values.
 */
function mergeImportFlags(merged: EdgeFactType, edge: EdgeFactType): void {
    const isDynamic =
        (merged.dynamic === true || edge.dynamic === true) &&
        !isStaticValue(merged) &&
        !isStaticValue(edge);
    if (edge.typeOnly !== true) {
        delete merged.typeOnly;
    }
    if (isDynamic) {
        merged.dynamic = true;
    } else {
        delete merged.dynamic;
    }
}

/** Whether an import is there when the file is loaded. */
function isStaticValue(edge: EdgeFactType): boolean {
    return edge.typeOnly !== true && edge.dynamic !== true;
}
