import type { KeyedValueType } from "../types/keyed-value.type.js";

/** The arguments of `mapKeys`. */
export type MapKeysArgumentsType<Source extends object> = {
    /** The object to copy. */
    object: Source;
    /** Returns the new key of an entry. */
    mapper: (value: KeyedValueType<Source>, key: string) => string;
};
