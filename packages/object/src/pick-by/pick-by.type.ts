import type { KeyedValueType } from "../types/keyed-value.type.js";

/** The arguments of `pickBy`. */
export type PickByArgumentsType<Source extends object> = {
    /** The object to copy from. */
    object: Source;
    /** Returns `true` for an entry the function keeps. */
    predicate: (value: KeyedValueType<Source>, key: string) => boolean;
};
