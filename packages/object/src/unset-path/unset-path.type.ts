import type { ObjectPathType } from "../types/object-path.type.js";

/** The arguments of `unsetPath`. */
export type UnsetPathArgumentsType<Source extends object> = {
    /** The object or array to copy. */
    object: Source;
    /** What to remove. */
    path: ObjectPathType;
};
