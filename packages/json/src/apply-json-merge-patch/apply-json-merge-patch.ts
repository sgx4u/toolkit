import { maximumDepth } from "../constants/depth.constant.js";
import { hasCycle, isObjectValue } from "../utils/json-data.util.js";
import type { ApplyJsonMergePatchArgumentsType } from "./apply-json-merge-patch.type.js";

/**
 * Applies an RFC 7396 JSON Merge Patch and returns the edited document.
 *
 * An object patch is merged key by key, and a `null` in it removes that key.
 * Any other patch, an array included, replaces what was there. `__proto__` keys
 * and `undefined` properties are ignored. The input is not changed; parts the
 * patch does not touch are shared with it. Below 500 levels, a patch value
 * replaces instead of merging, and so does a whole patch that contains itself,
 * which is not JSON.
 *
 * @example
 * applyJsonMergePatch({ document: { a: 1, b: 2 }, patch: { a: null, c: 3 } }); // { b: 2, c: 3 }
 * @see {@link createJsonMergePatch}
 */
export function applyJsonMergePatch({
    document,
    patch,
}: ApplyJsonMergePatchArgumentsType): unknown {
    // A value that holds itself is not JSON, so it is not walked.
    return hasCycle(patch) ? patch : merge(document, patch, 0);
}

/** Merges one level. */
function merge(target: unknown, patch: unknown, depth: number): unknown {
    if (!isObjectValue(patch) || depth >= maximumDepth) return patch;

    const result: Record<string, unknown> = isObjectValue(target)
        ? { ...target }
        : {};
    for (const [key, value] of Object.entries(patch)) {
        if (key === "__proto__" || value === undefined) continue;

        if (value === null) {
            delete result[key];
        } else {
            result[key] = merge(result[key], value, depth + 1);
        }
    }

    return result;
}
