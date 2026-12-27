import type { PathSegmentType } from "../types/object-path.type.js";

/** The arguments of `findPath` and `findValue`. */
export type FindPathArgumentsType = {
    /** The object or array to search. */
    object: object;
    /** Returns `true` for the value to find. */
    predicate: (value: unknown, path: PathSegmentType[]) => boolean;
};
