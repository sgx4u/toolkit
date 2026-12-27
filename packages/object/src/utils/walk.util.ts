import type { PathSegmentType } from "../types/object-path.type.js";
import { isContainer } from "./is-container.util.js";
import { readOwn } from "./read-own.util.js";
import { toSegment } from "./to-segment.util.js";
import { planWalk } from "./walk-plan.util.js";

/**
 * Visits every value inside the plain objects and arrays of `root`, parents before children, until
 * `visit` returns `true`. Linked data is walked as `planWalk` says. A class instance given as `root`
 * is read by its own properties.
 */
export function walkValues(
    root: object,
    visit: (value: unknown, path: PathSegmentType[]) => boolean,
): void {
    const start = readOwn(root);
    const plan = planWalk(start, listContainers);
    walk(start, [], undefined);

    /** Visits the children of `node`, and reports whether the walk was stopped. */
    function walk(
        node: unknown,
        path: PathSegmentType[],
        holder: object | undefined,
    ): boolean {
        if (!isContainer(node) || !plan.enter(node, holder)) return false;

        for (const [key, child] of Object.entries(node)) {
            const childPath = [...path, toSegment(node, key)];
            if (visit(child, childPath) || walk(child, childPath, node)) {
                return true;
            }
        }

        return false;
    }
}

/** Lists the plain objects and arrays directly inside an object. */
export function listContainers(node: object): object[] {
    return Object.values(node).filter(isContainer);
}
