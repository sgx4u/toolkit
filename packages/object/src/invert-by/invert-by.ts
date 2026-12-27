import { toText } from "../utils/to-text.util.js";
import type { InvertByArgumentsType } from "./invert-by.type.js";

/**
 * Lists the keys of an object under the value each one holds.
 *
 * Keys keep their order inside a group. Without `toKey`, a value is grouped by its text, and one
 * with no text form, such as `Object.create(null)`, is grouped as `"[object Object]"`.
 *
 * @example
 * invertBy({ object: { ann: "admin", bob: "user", cy: "admin" } });
 * // { admin: ["ann", "cy"], user: ["bob"] }
 *
 * @see {@link invert}
 */
export function invertBy<Source extends object>({
    object,
    toKey = toText,
}: InvertByArgumentsType<Source>): Record<string, string[]> {
    const groups = new Map<string, string[]>();
    for (const [key, value] of Object.entries(object)) {
        const group = toKey(value);
        const keys = groups.get(group);
        if (keys === undefined) groups.set(group, [key]);
        else keys.push(key);
    }

    return Object.fromEntries(groups);
}
