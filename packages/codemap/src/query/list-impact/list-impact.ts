import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import {
    compareLinks,
    listDependents,
    listGroup,
} from "../usage-graph/usage-graph.js";
import type { UsageGraphType } from "../usage-graph/usage-graph.type.js";
import type { ImpactType } from "./list-impact.type.js";

/**
 * Lists everything that depends on the targets, directly and through others,
 * nearest first and then by id. A file or class counts with what it holds, and
 * none of that is listed.
 */
export function listImpact(
    graph: UsageGraphType,
    targets: readonly string[],
): ImpactType[] {
    const queue = [
        ...new Set(targets.flatMap((target) => listGroup(graph, target))),
    ];
    const distances = new Map(queue.map((id) => [id, 0]));
    const impacts: ImpactType[] = [];

    for (const through of queue) {
        const distance = (distances.get(through) as number) + 1;
        const dependents = [...listDependents(graph, through)];
        for (const { id, rel } of dependents.sort(compareLinks)) {
            if (!distances.has(id)) {
                distances.set(id, distance);
                queue.push(id);
                impacts.push({ id, distance, rel, through });
            }
        }
    }

    return impacts.sort(
        (left, right) =>
            left.distance - right.distance ||
            compareCodeUnits(left.id, right.id),
    );
}
