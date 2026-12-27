import { isPlainObject } from "../is-plain-object/is-plain-object.js";
import { copyLevels } from "../utils/copy-levels.util.js";
import { isContainer } from "../utils/is-container.util.js";
import { defineKey } from "../utils/safe-key.util.js";

/**
 * Copies a value and everything nested in it.
 *
 * Plain objects, arrays, `Date`, `RegExp`, `Map`, `Set` and typed arrays are copied, and references
 * that repeat, including a value inside itself, stay repeated in the copy. Functions, class
 * instances (also one given as `value`), every other object and anything below 500 levels are taken
 * by reference. A subclass of `Date`, `RegExp`, `Map`, `Set` or `Array` is copied as the built-in
 * it extends, and a typed array keeps its class, such as a Node `Buffer`. Symbol keys are not
 * copied.
 *
 * @example
 * cloneDeep({ a: [new Date(0)] });
 * // { a: [new Date(0)] }, with a separate array and date
 */
export function cloneDeep<Value>(value: Value): Value {
    return copyLevels({
        root: value,
        toEmpty: createCopy,
        fill: fillCopy,
    }) as Value;
}

/** Copies the contents of one object into the copy `createCopy` made. */
function fillCopy(
    value: object,
    target: object,
    copy: (value: unknown) => unknown,
): void {
    if (target instanceof Map) {
        for (const [key, item] of value as Map<unknown, unknown>) {
            target.set(copy(key), copy(item));
        }
    } else if (target instanceof Set) {
        for (const item of value as Set<unknown>) target.add(copy(item));
    } else if (isContainer(target)) {
        for (const [key, item] of Object.entries(value)) {
            defineKey(target, key, copy(item));
        }
    }
}

/** Makes the copy of one object before its contents, or nothing for a kind that is not copied. */
function createCopy(value: object): object | undefined {
    if (Array.isArray(value)) return new Array<unknown>(value.length);
    if (isPlainObject(value)) {
        return Object.create(
            Object.getPrototypeOf(value) as object | null,
        ) as object;
    }

    if (value instanceof Date) return new Date(value.getTime());
    if (value instanceof RegExp) return new RegExp(value);
    if (value instanceof Map) return new Map();
    if (value instanceof Set) return new Set();
    if (ArrayBuffer.isView(value) && !(value instanceof DataView)) {
        // The own `slice` of a Node `Buffer` shares its memory. This one copies any typed array.
        return Uint8Array.prototype.slice.call(value);
    }

    return undefined;
}
