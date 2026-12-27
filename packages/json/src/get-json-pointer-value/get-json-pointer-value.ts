import { parseJsonPointer } from "../parse-json-pointer/parse-json-pointer.js";
import { missing, readPath } from "../utils/json-pointer.util.js";
import type { GetJsonPointerValueArgumentsType } from "./get-json-pointer-value.type.js";

/**
 * Returns the value a JSON Pointer names in a document.
 *
 * A malformed pointer, or one that leads nowhere, returns `undefined`. Only own
 * properties are read.
 *
 * @example
 * getJsonPointerValue({ document: { a: [5, 6] }, pointer: "/a/1" }); // 6
 * getJsonPointerValue({ document: {}, pointer: "/a" }); // undefined
 * @see {@link queryJson}
 * @see {@link findJsonPointerPosition} Finds where a pointer stands in text.
 */
export function getJsonPointerValue({
    document,
    pointer,
}: GetJsonPointerValueArgumentsType): unknown {
    const tokens = parseJsonPointer(pointer);
    if (tokens === undefined) return undefined;

    const value = readPath(document, tokens);

    return value === missing ? undefined : value;
}
