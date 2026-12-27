import type { ObjectPathType } from "../types/object-path.type.js";

/** The arguments of `hasPath`. */
export type HasPathArgumentsType = {
    /** The value to look in. */
    object: unknown;
    /** The path to look for. */
    path: ObjectPathType;
};
