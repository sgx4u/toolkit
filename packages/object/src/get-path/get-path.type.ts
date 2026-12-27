import type { ObjectPathType } from "../types/object-path.type.js";

/** The arguments of `getPath`. */
export type GetPathArgumentsType<Value> = {
    /** The value to read from. */
    object: unknown;
    /** Where to read. */
    path: ObjectPathType;
    /**
     * Returned when the path is missing or holds `undefined`.
     *
     * @defaultValue `undefined`
     */
    fallback?: Value;
};
