import type { JsonErrorType } from "../find-json-error/find-json-error.type.js";
import type { JsonValueType } from "../types/json-value.type.js";

/** The value that `parseJsonc` read, or where and why the text is wrong. */
export type JsoncResultType =
    | { success: true; value: JsonValueType }
    | { success: false; error: JsonErrorType };
