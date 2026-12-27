import { maximumDepth } from "../constants/depth.constant.js";
import {
    hasCycle,
    isEqualJson,
    isObjectValue,
    listKeys,
} from "../utils/json-data.util.js";
import type { CreateJsonMergePatchArgumentsType } from "./create-json-merge-patch.type.js";

/**
 * Returns an RFC 7396 JSON Merge Patch that turns `before` into `after`.
 *
 * For two objects, the patch holds only the keys that changed, with `null` for
 * a removed one, so equal objects give `{}`. Otherwise it is `after`. A merge
 * patch cannot store `null`: a key that `after` sets to `null` is removed when
 * the patch is applied. Use {@link createJsonPatch} when that matters. An
 * `after` that contains itself is not JSON and is returned as it is. Values
 * nested deeper than 500 levels are not compared, and count as changed.
 *
 * Both values must be JSON data: a `Date`, `Map` or `Set` is read as an object
 * with no keys, so a change in it is lost. Pass such values through
 * {@link toJsonValue} first, with `maximumItems: Infinity`: by default it cuts
 * a large value, and changes past the cut are lost.
 *
 * @example
 * createJsonMergePatch({ before: { a: 1, b: 2 }, after: { b: 3 } }); // { a: null, b: 3 }
 * @see {@link applyJsonMergePatch}
 * @see {@link toJsonValue}
 */
export function createJsonMergePatch({
    before,
    after,
}: CreateJsonMergePatchArgumentsType): unknown {
    // A value that holds itself is not JSON, so it is not walked.
    return hasCycle(after) ? after : diff(before, after, 0);
}

/** Builds the patch for one level. */
function diff(before: unknown, after: unknown, depth: number): unknown {
    if (!isObjectValue(before) || !isObjectValue(after)) return after;
    if (depth >= maximumDepth) return after;

    const patch: Record<string, unknown> = {};
    const newKeys = new Set(listKeys(after));
    for (const key of listKeys(before)) {
        if (!newKeys.has(key)) patch[key] = null;
    }

    for (const key of newKeys) {
        if (!isEqualJson(before[key], after[key])) {
            patch[key] = diff(before[key], after[key], depth + 1);
        }
    }

    return patch;
}
