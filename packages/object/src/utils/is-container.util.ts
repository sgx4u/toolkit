import { isPlainObject } from "../is-plain-object/is-plain-object.js";

/** Says whether a value is one a function goes into: a plain object or an array. */
export function isContainer(
    value: unknown,
): value is Record<string, unknown> | unknown[] {
    return Array.isArray(value) || isPlainObject(value);
}
