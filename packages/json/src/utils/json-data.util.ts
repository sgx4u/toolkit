import { maximumDepth } from "../constants/depth.constant.js";

/** Reports whether a JSON value is an object, not an array or `null`. */
export function isObjectValue(
    value: unknown,
): value is Record<string, unknown> {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** Lists the keys JSON would write for an object, without `__proto__`. */
export function listKeys(value: Record<string, unknown>): string[] {
    return Object.keys(value).filter(
        (key) => key !== "__proto__" && value[key] !== undefined,
    );
}

/**
 * Reports whether a value holds itself, which JSON data never does. A walk by
 * depth alone does not end in time on such a value. It looks 500 levels deep
 * and reads each object once.
 */
export function hasCycle(value: unknown): boolean {
    const path = new Set<object>();
    const done = new Set<object>();

    /** Reports whether an item is inside itself, or holds one that is. */
    function visit(item: unknown): boolean {
        if (item === null || typeof item !== "object") return false;
        if (path.has(item)) return true;
        if (done.has(item) || path.size >= maximumDepth) return false;

        path.add(item);
        const isFound = Object.values(item).some(visit);
        path.delete(item);
        done.add(item);

        return isFound;
    }

    return visit(value);
}

/** Compares two JSON values; key order does not matter. */
export function isEqualJson(
    first: unknown,
    second: unknown,
    depth = 0,
): boolean {
    if (first === second) return true;
    if (depth >= maximumDepth) return false;

    if (Array.isArray(first) && Array.isArray(second)) {
        return (
            first.length === second.length &&
            first.every((item, i) => isEqualJson(item, second[i], depth + 1))
        );
    }

    if (!isObjectValue(first) || !isObjectValue(second)) return false;

    const keys = listKeys(first);

    return (
        keys.length === listKeys(second).length &&
        keys.every((key) => isEqualJson(first[key], second[key], depth + 1))
    );
}
