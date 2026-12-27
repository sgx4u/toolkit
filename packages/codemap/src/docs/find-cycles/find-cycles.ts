import { compareCodeUnits } from "../../utils/compare-code-units.util.js";

/** Finds the cycles of a dependency graph. */
export function findCycles(
    dependencies: ReadonlyMap<string, readonly string[]>,
): string[][] {
    const cycles: string[][] = [];
    const reported = new Set<string>();

    for (const start of [...dependencies.keys()].sort(compareCodeUnits)) {
        const cycle = reported.has(start)
            ? undefined
            : findShortestCycle(start, dependencies);
        if (cycle !== undefined) {
            cycles.push(cycle);
            cycle.forEach((item) => reported.add(item));
        }
    }

    return cycles;
}

/** A breadth-first search from an item back to itself. */
function findShortestCycle(
    start: string,
    dependencies: ReadonlyMap<string, readonly string[]>,
): string[] | undefined {
    const paths: string[][] = [[start]];
    const seen = new Set<string>();

    for (const route of paths) {
        for (const next of dependencies.get(route.at(-1) as string) ?? []) {
            if (next === start) {
                return [...route, start];
            }
            if (!seen.has(next)) {
                seen.add(next);
                paths.push([...route, next]);
            }
        }
    }

    return undefined;
}
