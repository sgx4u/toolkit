import type { KeyedValueType } from "../types/keyed-value.type.js";

/** The arguments of `invertBy`. */
export type InvertByArgumentsType<Source extends object> = {
    /** The object to invert. */
    object: Source;
    /**
     * Returns the group of a value.
     *
     * @defaultValue the text of the value
     */
    toKey?: (value: KeyedValueType<Source>) => string;
};
