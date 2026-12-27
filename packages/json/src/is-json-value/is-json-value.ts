import { maximumDepth } from "../constants/depth.constant.js";
import type { JsonValueType } from "../types/json-value.type.js";

/**
 * Reports whether a value is JSON data, so writing and parsing it keeps it.
 *
 * `null`, booleans, strings, finite numbers, arrays and plain objects of these
 * pass. `undefined`, a function, a `BigInt`, `NaN`, a class instance such as a
 * `Date`, a cycle and nesting deeper than 500 do not, and neither does an array
 * with a hole or an extra property, and a value with a getter that throws. Some
 * values pass and are changed: `-0` is read back as `0`, an instance of an
 * `Array` subclass as a plain array, and a property with a symbol key, or one
 * that is not enumerable, is left out.
 *
 * @example
 * isJsonValue({ a: [1, null] }); // true
 * isJsonValue({ a: undefined }); // false
 * @see {@link toJsonValue}
 */
export function isJsonValue(value: unknown): value is JsonValueType {
    try {
        return isJsonNode(value, new Set(), new Set());
    } catch {
        // A getter that throws.
        return false;
    }
}

/** Checks one node; `checked` holds shared nodes that have already passed. */
function isJsonNode(
    value: unknown,
    ancestors: Set<object>,
    checked: Set<object>,
): boolean {
    if (value === null) return true;
    if (typeof value === "string" || typeof value === "boolean") return true;
    if (typeof value === "number") return Number.isFinite(value);
    if (typeof value !== "object") return false;
    if (checked.has(value)) return true;
    if (ancestors.has(value) || ancestors.size >= maximumDepth) return false;

    if (Array.isArray(value)) {
        if (!hasOnlyItems(value)) return false;
    } else {
        const prototype: unknown = Object.getPrototypeOf(value);
        if (prototype !== Object.prototype && prototype !== null) return false;
    }

    ancestors.add(value);
    const isValid = Object.values(value).every((item) =>
        isJsonNode(item, ancestors, checked),
    );
    ancestors.delete(value);
    if (isValid) checked.add(value);

    return isValid;
}

/**
 * Reports whether the keys of an array are its indexes and nothing else. Index
 * keys come first and in order, so the key at the last place tells.
 */
function hasOnlyItems(list: unknown[]): boolean {
    const keys = Object.keys(list);

    return (
        keys.length === list.length &&
        (list.length === 0 || keys.at(-1) === String(list.length - 1))
    );
}
