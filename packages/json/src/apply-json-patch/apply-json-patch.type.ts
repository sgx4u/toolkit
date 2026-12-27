import type { JsonPatchOperationType } from "../types/json-patch.type.js";

/** The arguments of `applyJsonPatch`. */
export type ApplyJsonPatchArgumentsType = {
    /** The JSON data to edit. It is not changed. */
    document: unknown;
    /** RFC 6902 operations, applied in order. */
    patch: readonly JsonPatchOperationType[];
};
