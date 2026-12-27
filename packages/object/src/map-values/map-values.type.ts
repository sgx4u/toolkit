import type { KeyedValueType } from "../types/keyed-value.type.js";

/** The arguments of `mapValues`. */
export type MapValuesArgumentsType<Source extends object, Result> = {
    /** The object to copy. */
    object: Source;
    /** Returns the new value of an entry. */
    mapper: (value: KeyedValueType<Source>, key: string) => Result;
};
