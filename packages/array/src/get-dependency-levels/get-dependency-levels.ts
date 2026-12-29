import type {
    DependencyLevelsType,
    GetDependencyLevelsArgumentsType,
} from "./get-dependency-levels.type.js";
import { listDependents } from "../utils/dependency.util.js";

/**
 * Groups items into levels that can run one after another, where the items of
 * one level do not depend on each other.
 *
 * Use it to run build steps, migrations or workflow tasks as parallel as their
 * dependencies allow: finish a level, then start the next. Every item sits in
 * the earliest level it can. A dependency key that no item has is ignored.
 * When two items share a key, a dependency on that key names the first of
 * them. An empty array gives `{ levels: [], blocked: [] }`. The input is not
 * mutated.
 *
 * @example
 * getDependencyLevels({
 *     array: [
 *         { id: "app", needs: ["api", "ui"] },
 *         { id: "api", needs: [] },
 *         { id: "ui", needs: [] },
 *     ],
 *     by: "id",
 *     dependsOn: (task) => task.needs,
 * }).levels.map((level) => level.map((task) => task.id))
 * // [["api", "ui"], ["app"]]
 * @see {@link sortTopologically} Returns one flat order, and the cycles as groups.
 */
export function getDependencyLevels<Item>({
    array,
    by,
    dependsOn,
}: GetDependencyLevelsArgumentsType<Item>): DependencyLevelsType<Item> {
    const dependents = listDependents({ array, by, dependsOn });
    const waitingFor = array.map(() => 0);
    for (const indexes of dependents) {
        for (const index of indexes) {
            waitingFor[index] = (waitingFor[index] as number) + 1;
        }
    }

    const levels: Item[][] = [];
    let ready = [...array.keys()].filter((index) => waitingFor[index] === 0);
    while (ready.length > 0) {
        levels.push(ready.map((index) => array[index] as Item));
        const next: number[] = [];
        for (const done of ready) {
            for (const index of dependents[done] as number[]) {
                waitingFor[index] = (waitingFor[index] as number) - 1;
                if (waitingFor[index] === 0) next.push(index);
            }
        }

        ready = next.sort((left, right) => left - right);
    }

    return {
        levels,
        blocked: array.filter((_, index) => waitingFor[index] !== 0),
    };
}
