import type { GraphTreeType } from "../build-tree/build-tree.type.js";

/** A node and every node above it, nearest first, up to the project. */
export function listAncestors(
    id: string,
    tree: Pick<GraphTreeType, "parents">,
): string[] {
    const chain: string[] = [];
    let current: string | undefined = id;
    while (current !== undefined) {
        chain.push(current);
        current = tree.parents.get(current);
    }

    return chain;
}
