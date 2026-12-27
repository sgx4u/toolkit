import type { ObjectPathType } from "../types/object-path.type.js";

/** The arguments of `pickPaths` and `omitPaths`. */
export type PickPathsArgumentsType<Source extends object> = {
    /** The object or array to copy from. */
    object: Source;
    /** The paths to keep or to leave out. */
    paths: readonly ObjectPathType[];
};
