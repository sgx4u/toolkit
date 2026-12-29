import type { GraphTreeType } from "../build-tree/build-tree.type.js";

/**
 * The class a class member belongs to: the id up to the first `.` after the
 * `#`, when that is a declaration of the map. A class name holds no `.`, but a
 * member name such as `[Symbol.iterator]` or `static.of` does.
 */
export function findOwnerId(
    id: string,
    tree: Pick<GraphTreeType, "parents">,
): string | undefined {
    const hash = id.indexOf("#");
    const end = hash === -1 ? -1 : id.indexOf(".", hash);
    if (end === -1) {
        return undefined;
    }

    const ownerId = id.slice(0, end);

    return tree.parents.has(ownerId) ? ownerId : undefined;
}
