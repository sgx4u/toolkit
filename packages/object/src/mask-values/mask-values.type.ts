import type { ObjectPathType } from "../types/object-path.type.js";

/** The arguments of `maskValues`. */
export type MaskValuesArgumentsType<Source extends object> = {
    /** The object or array to copy. */
    object: Source;
    /**
     * Key names to mask wherever they appear. The match is exact, except that the names in
     * a `Headers` match in any case.
     *
     * @defaultValue `[]`
     */
    keys?: readonly string[];
    /**
     * Paths to mask. The last key is masked wherever the object that holds it appears.
     *
     * @defaultValue `[]`
     */
    paths?: readonly ObjectPathType[];
    /**
     * What replaces a masked value.
     *
     * @defaultValue `"***"`
     */
    mask?: string;
};
