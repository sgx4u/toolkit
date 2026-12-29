import type {
    SortTopologicallyArgumentsType,
    SortTopologicallyResultType,
} from "./sort-topologically.type.js";
import { listDependents } from "../utils/dependency.util.js";
import { pushHeapEntry, replaceFirstHeapEntry } from "../utils/heap.util.js";

/**
 * Orders items so each comes after the items it depends on.
 *
 * `sorted` always holds every item once. Among items, or cycle groups, whose
 * dependencies are already placed, the one that appears first in the input is
 * placed next. `cycles` lists the strongly connected groups, including an item
 * that depends on itself, each in input order, in the order those groups
 * appear in `sorted`. Everything outside a cycle is still ordered around the
 * group. A dependency key that no item has is ignored. When two items share a
 * key, a dependency on that key names the first of them. An empty array gives
 * `{ sorted: [], cycles: [] }`. The walk uses its own stack, so a chain of
 * 100,000 items does not overflow the call stack. The input is not mutated.
 *
 * @returns The ordered items and the cycle groups.
 * @example
 * sortTopologically({
 *     array: [{ id: "app", needs: ["lib"] }, { id: "lib", needs: [] }],
 *     by: "id",
 *     dependsOn: (item) => item.needs,
 * }).sorted.map((item) => item.id)
 * // ["lib", "app"]
 * @see {@link getDependencyLevels} Groups the items that can run at the same time.
 * @see {@link sortBy} Sorts by keys, not by dependencies.
 */
export function sortTopologically<Item>({
    array,
    by,
    dependsOn,
}: SortTopologicallyArgumentsType<Item>): SortTopologicallyResultType<Item> {
    const dependents = listDependents({ array, by, dependsOn });
    const groups = orderGroups(findGroups(dependents), dependents);
    const isCycle = (group: readonly number[]): boolean =>
        group.length > 1 ||
        group.some((index) => dependents[index]?.includes(index));
    const readItems = (group: readonly number[]): Item[] =>
        group.map((index) => array[index] as Item);

    return {
        sorted: groups.flatMap(readItems),
        cycles: groups.filter(isCycle).map(readItems),
    };
}

/**
 * Splits the indexes into groups that depend on each other in a circle, with
 * Tarjan's algorithm; an index outside every circle is a group of one. The
 * indexes of a group are ascending, and the groups come in the order of their
 * first index.
 */
function findGroups(dependents: readonly number[][]): number[][] {
    const groups: number[][] = [];
    // Counts up from 1 in the order of the first visit; 0 is not visited yet.
    const visitedAt = dependents.map(() => 0);
    // The earliest open index each one reaches, Infinity once it has a group.
    const earliest = dependents.map(() => 0);
    const nextEdge = dependents.map(() => 0);
    const open: number[] = [];
    let visitCount = 0;

    for (const start of dependents.keys()) {
        const path = visitedAt[start] === 0 ? [start] : [];
        while (path.length > 0) {
            const index = path[path.length - 1] as number;
            if (visitedAt[index] === 0) {
                visitCount += 1;
                visitedAt[index] = visitCount;
                earliest[index] = visitCount;
                open.push(index);
            }

            const edge = nextEdge[index] as number;
            const next = dependents[index]?.[edge];
            if (next === undefined) {
                path.pop();
                if (earliest[index] === visitedAt[index]) {
                    const group = open.splice(open.lastIndexOf(index));
                    for (const member of group) earliest[member] = Infinity;
                    groups.push(group.sort(compareNumbers));
                }
            } else if (visitedAt[next] === 0) {
                // The edge is read again once `next` is done.
                path.push(next);
            } else {
                nextEdge[index] = edge + 1;
                earliest[index] = Math.min(
                    earliest[index] as number,
                    earliest[next] as number,
                );
            }
        }
    }

    return groups.sort((left, right) =>
        compareNumbers(left[0] as number, right[0] as number),
    );
}

/**
 * Orders groups so each comes after the groups it depends on. Of the groups
 * that are ready, the first in `groups` is taken.
 */
function orderGroups(
    groups: readonly number[][],
    dependents: readonly number[][],
): number[][] {
    const groupOf = dependents.map(() => 0);
    groups.forEach((group, place) => {
        for (const index of group) groupOf[index] = place;
    });

    // One entry per dependency, so a group can be listed more than once.
    const dependentGroups = groups.map((group, place) =>
        group
            .flatMap((index) => dependents[index] as number[])
            .map((index) => groupOf[index] as number)
            .filter((dependent) => dependent !== place),
    );
    const waitingFor = groups.map(() => 0);
    for (const dependent of dependentGroups.flat()) {
        waitingFor[dependent] = (waitingFor[dependent] as number) + 1;
    }

    const ready = [...groups.keys()].filter((place) => waitingFor[place] === 0);
    const ordered: number[][] = [];
    while (ready.length > 0) {
        const place = ready[0] as number;
        const last = ready.pop() as number;
        if (ready.length > 0) {
            replaceFirstHeapEntry(ready, last, compareNumbers);
        }

        ordered.push(groups[place] as number[]);
        for (const dependent of dependentGroups[place] as number[]) {
            waitingFor[dependent] = (waitingFor[dependent] as number) - 1;
            if (waitingFor[dependent] === 0) {
                pushHeapEntry(ready, dependent, compareNumbers);
            }
        }
    }

    return ordered;
}

/** Orders numbers from smallest to largest. */
function compareNumbers(left: number, right: number): number {
    return left - right;
}
