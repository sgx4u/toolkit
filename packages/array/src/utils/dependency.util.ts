import type { SortTopologicallyArgumentsType } from "../sort-topologically/sort-topologically.type.js";
import { resolveIteratee } from "./iteratee.util.js";

/**
 * Lists, for each item, the indexes of the items that depend on it, each once.
 *
 * An item that depends on itself is in its own list. A key that no item has is
 * skipped, and a key several items share names the first of them.
 */
export function listDependents<Item>({
    array,
    by,
    dependsOn,
}: SortTopologicallyArgumentsType<Item>): number[][] {
    const readKey = resolveIteratee(by);
    const firstIndexByKey = new Map<unknown, number>();
    array.forEach((item, index) => {
        const key = readKey(item, index, array);
        if (!firstIndexByKey.has(key)) firstIndexByKey.set(key, index);
    });

    const dependents: number[][] = array.map(() => []);
    array.forEach((item, index) => {
        for (const key of new Set(dependsOn(item, index, array))) {
            const dependency = firstIndexByKey.get(key);
            if (dependency !== undefined) dependents[dependency]?.push(index);
        }
    });

    return dependents;
}
