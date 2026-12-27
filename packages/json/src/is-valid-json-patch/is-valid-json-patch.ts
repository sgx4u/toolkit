import { parseJsonPointer } from "../parse-json-pointer/parse-json-pointer.js";
import type { JsonPatchOperationType } from "../types/json-patch.type.js";
import { isObjectValue } from "../utils/json-data.util.js";

/**
 * Reports whether a value is a well-formed RFC 6902 JSON Patch, such as one a
 * model wrote.
 *
 * Every operation needs a known `op` and a `path` that is a JSON Pointer;
 * `add`, `replace` and `test` need a `value`, and `move` and `copy` need a
 * `from` pointer. Extra fields are allowed. It does not say whether the patch
 * fits a document.
 *
 * @example
 * isValidJsonPatch([{ op: "remove", path: "/a" }]); // true
 * isValidJsonPatch([{ op: "add", path: "/a" }]); // false
 * @see {@link applyJsonPatch}
 */
export function isValidJsonPatch(
    value: unknown,
): value is JsonPatchOperationType[] {
    return Array.isArray(value) && value.every(isOperation);
}

/** Checks one operation. */
function isOperation(operation: unknown): boolean {
    if (!isObjectValue(operation) || !isPointer(operation["path"])) {
        return false;
    }

    switch (operation["op"]) {
        case "add":
        case "replace":
        case "test":
            return Object.hasOwn(operation, "value");
        case "remove":
            return true;
        case "move":
        case "copy":
            return isPointer(operation["from"]);
        default:
            return false;
    }
}

/** Checks that a value is a JSON Pointer. */
function isPointer(value: unknown): boolean {
    return typeof value === "string" && parseJsonPointer(value) !== undefined;
}
