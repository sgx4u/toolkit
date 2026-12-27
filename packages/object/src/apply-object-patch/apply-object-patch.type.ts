import type { ObjectChangeType } from "../types/object-change.type.js";

/** The arguments of `applyObjectPatch` and `revertObjectPatch`. */
export type ApplyObjectPatchArgumentsType<Source> = {
    /** The value to change a copy of. */
    object: Source;
    /** The changes, as `diffObjects` lists them. */
    patch: readonly ObjectChangeType[];
};
