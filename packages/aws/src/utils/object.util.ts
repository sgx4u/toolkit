import { createArgumentError, describeValue } from "./argument.util.js";

/**
 * Says whether a value is written as `{}` or has no prototype, also when it
 * comes from another realm, as a test runner's parsed JSON can.
 */
export function isPlainObject(
    value: unknown,
): value is Record<string, unknown> {
    if (typeof value !== "object" || value === null) return false;
    const prototype = Object.getPrototypeOf(value) as object | null;

    return prototype === null || Object.getPrototypeOf(prototype) === null;
}

/** Tells whether a value is a `Uint8Array`, also one of another realm. */
export function isBytes(value: unknown): value is Uint8Array {
    return Object.prototype.toString.call(value) === "[object Uint8Array]";
}

/**
 * Rejects a record that is not a plain object. A `Headers`, `Map` or `Date`
 * has no entries of its own, so it would be read as empty.
 *
 * @throws {RangeError} When it is not a plain object.
 */
export function assertPlainObject(
    functionName: string,
    name: string,
    value: unknown,
): void {
    if (isPlainObject(value)) return;

    throw createArgumentError(
        functionName,
        name,
        "a plain object",
        describeKind(value),
    );
}

/** Says what kind of value was refused, without quoting it. */
export function describeKind(value: unknown): string {
    return typeof value === "object" && value !== null
        ? "an object that is not plain"
        : describeValue(value);
}
