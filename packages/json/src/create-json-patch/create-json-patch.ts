import { maximumDepth } from "../constants/depth.constant.js";
import { formatJsonPointer } from "../format-json-pointer/format-json-pointer.js";
import type { JsonPatchOperationType } from "../types/json-patch.type.js";
import {
    hasCycle,
    isEqualJson,
    isObjectValue,
    listKeys,
} from "../utils/json-data.util.js";
import type { CreateJsonPatchArgumentsType } from "./create-json-patch.type.js";

/**
 * Returns an RFC 6902 JSON Patch that turns `before` into `after`.
 *
 * It uses only `add`, `remove` and `replace`, and equal values give `[]`.
 * Objects are compared key by key. Arrays are compared index by index once the
 * equal items at both ends are set aside, so it is not the shortest patch when
 * items are reordered. Values in the patch are shared with `after`. An `after`
 * that contains itself is not JSON: it replaces the whole document. Values
 * nested deeper than 500 levels are not compared, and count as changed.
 *
 * Both values must be JSON data: a `Date`, `Map` or `Set` is compared as an
 * object with no keys, so a change in it is lost. Pass such values through
 * {@link toJsonValue} first, with `maximumItems: Infinity`: by default it cuts
 * a large value, and changes past the cut are lost.
 *
 * @example
 * createJsonPatch({ before: { a: 1, b: 2 }, after: { a: 3 } });
 * // [{ op: "replace", path: "/a", value: 3 }, { op: "remove", path: "/b" }]
 * createJsonPatch({ before: [1, 3], after: [1, 2, 3] }); // [{ op: "add", path: "/1", value: 2 }]
 * @see {@link applyJsonPatch}
 * @see {@link toJsonValue}
 */
export function createJsonPatch({
    before,
    after,
}: CreateJsonPatchArgumentsType): JsonPatchOperationType[] {
    // Not JSON, so it is not walked: it replaces the whole document.
    if (hasCycle(after)) return [{ op: "replace", path: "", value: after }];

    const patch: JsonPatchOperationType[] = [];
    addChanges(before, after, [], patch);

    return patch;
}

/** Appends the operations for one pair of values at `path`. */
function addChanges(
    before: unknown,
    after: unknown,
    path: (string | number)[],
    patch: JsonPatchOperationType[],
): void {
    if (isEqualJson(before, after)) return;

    if (path.length < maximumDepth) {
        if (Array.isArray(before) && Array.isArray(after)) {
            addArrayChanges(before, after, path, patch);
            return;
        }

        if (isObjectValue(before) && isObjectValue(after)) {
            addObjectChanges(before, after, path, patch);
            return;
        }
    }

    patch.push({ op: "replace", path: formatJsonPointer(path), value: after });
}

/** Appends the operations that turn one array into another. */
function addArrayChanges(
    before: unknown[],
    after: unknown[],
    path: (string | number)[],
    patch: JsonPatchOperationType[],
): void {
    const shortest = Math.min(before.length, after.length);
    let start = 0;
    while (start < shortest && isEqualJson(before[start], after[start])) {
        start += 1;
    }

    let end = 0;
    while (
        end < shortest - start &&
        isEqualJson(before.at(-1 - end), after.at(-1 - end))
    ) {
        end += 1;
    }

    const oldEnd = before.length - end;
    const newEnd = after.length - end;
    const shared = Math.min(oldEnd, newEnd);
    for (let index = start; index < shared; index += 1) {
        addChanges(before[index], after[index], [...path, index], patch);
    }

    // Each removal shifts the next item down to the same index.
    for (let index = shared; index < oldEnd; index += 1) {
        patch.push({
            op: "remove",
            path: formatJsonPointer([...path, shared]),
        });
    }

    for (let index = shared; index < newEnd; index += 1) {
        patch.push({
            op: "add",
            path: formatJsonPointer([...path, index]),
            value: after[index],
        });
    }
}

/** Appends the operations that turn one object into another. */
function addObjectChanges(
    before: Record<string, unknown>,
    after: Record<string, unknown>,
    path: (string | number)[],
    patch: JsonPatchOperationType[],
): void {
    const oldKeys = new Set(listKeys(before));
    const newKeys = new Set(listKeys(after));
    for (const key of oldKeys) {
        if (newKeys.has(key)) {
            addChanges(before[key], after[key], [...path, key], patch);
        } else {
            patch.push({
                op: "remove",
                path: formatJsonPointer([...path, key]),
            });
        }
    }

    for (const key of newKeys) {
        if (oldKeys.has(key)) continue;

        patch.push({
            op: "add",
            path: formatJsonPointer([...path, key]),
            value: after[key],
        });
    }
}
