import type { ObjectPathType } from "../types/object-path.type.js";

/** The arguments of `setPath`. */
export type SetPathArgumentsType<Source extends object> = {
    /** The object or array to copy. */
    object: Source;
    /** Where to write. */
    path: ObjectPathType;
    /** What to write. */
    value: unknown;
};
