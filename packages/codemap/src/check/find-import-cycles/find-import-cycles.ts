import { sortTopologically } from "@sgx4u/array";
import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";

/** A group of files that all import each other, as one finding. */
type ImportCycleType = { id: string; reason: string };

/**
 * Finds the files that import each other when they are loaded: one finding per
 * group, with the shortest way round through its first file. Type-only imports
 * and `import()` are left out, since neither runs when a file is loaded.
 */
export function findImportCycles(
    facts: readonly FileFactsType[],
): ImportCycleType[] {
    const imports = new Map<string, string[]>(
        facts.map(({ file, edges }) => [
            file,
            edges
                .filter(
                    (edge) =>
                        edge.rel !== "calls" &&
                        edge.typeOnly !== true &&
                        edge.dynamic !== true,
                )
                .map((edge) => edge.to),
        ]),
    );

    const { cycles } = sortTopologically({
        array: [...imports.keys()],
        by: (file) => file,
        dependsOn: (file) => imports.get(file) ?? [],
    });

    // A file that only imports itself is no cycle between files.
    return cycles
        .filter((group) => group.length > 1)
        .map((group) => {
            const [first = ""] = [...group].sort(compareCodeUnits);
            const route = findWayBack(first, imports, new Set(group));
            const others =
                group.length > route.length - 1
                    ? ` (${group.length} files import each other)`
                    : "";

            return {
                id: first,
                reason: `import cycle: ${route.join(" -> ")}${others}`,
            };
        });
}

/** A breadth-first search from a file back to itself, inside its group. */
function findWayBack(
    start: string,
    graph: ReadonlyMap<string, readonly string[]>,
    group: ReadonlySet<string>,
): string[] {
    const cameFrom = new Map<string, string>();
    const queue = [start];
    for (const file of queue) {
        for (const next of graph.get(file) ?? []) {
            if (next === start) {
                const route = [start];
                for (let at = file; at !== start;) {
                    route.push(at);
                    at = cameFrom.get(at) as string;
                }

                return [start, ...route.reverse()];
            }
            if (group.has(next) && !cameFrom.has(next)) {
                cameFrom.set(next, file);
                queue.push(next);
            }
        }
    }

    return [start];
}
