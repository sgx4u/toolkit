import type { PathSegmentType } from "../types/object-path.type.js";

/** The arguments of `mapValuesDeep`. */
export type MapValuesDeepArgumentsType = {
    /** The object or array to copy. */
    object: object;
    /** Returns the new value of a leaf, given the segments that lead to it. */
    mapper: (value: unknown, path: PathSegmentType[]) => unknown;
};
