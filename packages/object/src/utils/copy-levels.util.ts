import { maxDepth } from "../constants/limit.constant.js";

/** What `copyLevels` needs to know about the values it copies. */
type CopyLevelsArgumentsType = {
    root: unknown;
    /** Returns the empty copy of an object, or `undefined` for one that is kept as it is. */
    toEmpty: (node: object) => object | undefined;
    /** Writes the contents of `node` into its copy, passing each nested value through `copy`. */
    fill: (
        node: object,
        target: object,
        copy: (value: unknown) => unknown,
    ) => void;
    /** Returns what takes the place of an object below `maxDepth` levels. The object itself by default. */
    toBelow?: (node: object) => unknown;
};

/**
 * Copies nested data one level at a time. An object met twice is copied once.
 *
 * Going level by level finds each object at its shortest distance from the root. A walk that goes
 * down one branch first can meet a record of a list at the end of a long chain of links, and would
 * cut it there although the list holds it near the root.
 */
export function copyLevels({
    root,
    toEmpty,
    fill,
    toBelow = (node) => node,
}: CopyLevelsArgumentsType): unknown {
    const copies = new Map<object, object>();
    let found: [object, object][] = [];
    let depth = 0;
    const result = copy(root);
    while (found.length > 0) {
        const level = found;
        found = [];
        depth += 1;
        for (const [node, target] of level) fill(node, target, copy);
    }

    return result;

    /** Returns the copy of one value, which is filled when its level has its turn. */
    function copy(value: unknown): unknown {
        if (typeof value !== "object" || value === null) return value;

        const known = copies.get(value);
        if (known !== undefined) return known;

        const target = toEmpty(value);
        if (target === undefined) return value;
        if (depth >= maxDepth) return toBelow(value);

        copies.set(value, target);
        found.push([value, target]);

        return target;
    }
}
