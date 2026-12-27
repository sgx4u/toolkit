import type { ObjectPathType } from "../types/object-path.type.js";

/** The arguments of `updatePath`. */
export type UpdatePathArgumentsType<Source extends object, Value> = {
    /** The object or array to copy. */
    object: Source;
    /** Where to write. */
    path: ObjectPathType;
    /** Returns the new value from the current one. */
    update: (value: Value | undefined) => unknown;
};
