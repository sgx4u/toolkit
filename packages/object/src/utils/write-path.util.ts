import { maxArrayIndex, maxDepth } from "../constants/limit.constant.js";
import type { PathSegmentType } from "../types/object-path.type.js";
import { isContainer } from "./is-container.util.js";
import { defineKey, isUnsafeKey } from "./safe-key.util.js";

/** What a write and a removal share. */
type PathChangeType = {
    target: unknown;
    segments: readonly PathSegmentType[];
    /** The copies made so far. They are changed in place, so many changes stay linear. */
    owned: WeakSet<object>;
};

/**
 * Returns `target` with `value` written at `segments`, copying each container that is not in
 * `owned` once. `target` itself comes back when the path cannot be written.
 */
export function writeInCopy({
    value,
    ...change
}: PathChangeType & { value: unknown }): unknown {
    const { target, segments } = change;
    if (!canWrite(target, segments)) return target;

    const { root, container } = copyContainers(change);
    defineKey(container, segments[segments.length - 1]!, value);

    return root;
}

/**
 * Returns `target` without the value at `segments`, copying each container that is not in `owned`
 * once. `target` itself comes back when the path cannot be removed.
 */
export function removeInCopy(change: PathChangeType): unknown {
    const { target, segments } = change;
    if (!canRemove(target, segments)) return target;

    const { root, container } = copyContainers(change);
    const last = segments[segments.length - 1]!;
    if (Array.isArray(container)) container.splice(Number(last), 1);
    else Reflect.deleteProperty(container, last);

    return root;
}

/**
 * Says whether the value at `segments` can be removed: it exists, every step is a plain object or
 * array, and an array is only entered or shortened by an index.
 */
export function canRemove(
    target: unknown,
    segments: readonly PathSegmentType[],
): boolean {
    if (!isUsablePath(segments)) return false;

    let value = target;

    return segments.every((key) => {
        if (!isContainer(value)) return false;
        // An empty slot of an array can be removed too, so a list of changes can shorten the array.
        const exists = Array.isArray(value)
            ? isArrayIndex(key) && Number(key) < value.length
            : Object.hasOwn(value, key);
        if (!exists) return false;

        value = readKey(value, key);

        return true;
    });
}

/** Says whether a path has a step, is within the depth limit and holds no unsafe key. */
export function isUsablePath(segments: readonly PathSegmentType[]): boolean {
    return (
        segments.length > 0 &&
        segments.length <= maxDepth &&
        !segments.some(isUnsafeKey)
    );
}

/** Says whether every step of a path can be written, without changing anything. */
function canWrite(
    target: unknown,
    segments: readonly PathSegmentType[],
): boolean {
    if (!isUsablePath(segments)) return false;

    let value = target;

    return segments.every((key) => {
        const container = toContainer(value, key);
        if (container === undefined) return false;
        if (Array.isArray(container)) {
            // Writing `length` would resize the array, and a copy or JSON loses any other named
            // property, such as -1.
            if (!isArrayIndex(key)) return false;

            // A high index past the end would make the array huge.
            const index = Number(key);
            if (index > maxArrayIndex && index >= container.length) {
                return false;
            }
        }

        value = readKey(container, key);

        return true;
    });
}

/** Says whether a key names an array item, and not a property such as `length` or `-1`. */
function isArrayIndex(key: PathSegmentType): boolean {
    return String(Number(key) >>> 0) === String(key);
}

/** Copies every container along a path that can be changed, and returns the first and the last. */
function copyContainers({ target, segments, owned }: PathChangeType): {
    root: object;
    container: object;
} {
    const root = copyOnce(target, segments[0]!, owned);
    let container = root;
    for (const [index, key] of segments.slice(0, -1).entries()) {
        const current = readKey(container, key);
        const child = copyOnce(current, segments[index + 1]!, owned);
        if (child !== current) defineKey(container, key, child);
        container = child;
    }

    return { root, container };
}

/** Returns a value as a container that may be changed: itself when it is in `owned`, or a copy. */
function copyOnce(
    value: unknown,
    key: PathSegmentType,
    owned: WeakSet<object>,
): object {
    const container = toContainer(value, key)!;
    if (owned.has(container)) return container;

    const copy = Array.isArray(container)
        ? container.slice()
        : { ...container };
    owned.add(copy);

    return copy;
}

/**
 * Returns a plain object or an array as it is, an empty container that suits `key` for a missing or
 * plain value, and `undefined` for any other object, which a path does not go into.
 */
function toContainer(value: unknown, key: PathSegmentType): object | undefined {
    if (isContainer(value)) return value;
    if (typeof value === "function") return undefined;
    if (typeof value === "object" && value !== null) return undefined;

    return typeof key === "number" ? [] : {};
}

/** Reads an own property, or `undefined` when there is none. */
function readKey(container: object, key: PathSegmentType): unknown {
    return Object.hasOwn(container, key)
        ? (container as Record<PathSegmentType, unknown>)[key]
        : undefined;
}
