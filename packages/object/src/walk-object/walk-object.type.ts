import type { PathSegmentType } from "../types/object-path.type.js";

/** The arguments of `walkObject`. */
export type WalkObjectArgumentsType = {
    /** The object or array to walk. */
    object: object;
    /** Called with each value and the segments that lead to it. */
    visit: (value: unknown, path: PathSegmentType[]) => void;
};
