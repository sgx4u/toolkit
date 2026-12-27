import type { KeyedValueType } from "../types/keyed-value.type.js";

/** The arguments of `mapEntries`. */
export type MapEntriesArgumentsType<Source extends object, Result> = {
    /** The object to copy. */
    object: Source;
    /** Returns the new key and value of an entry, or `undefined` to drop it. */
    mapper: (
        value: KeyedValueType<Source>,
        key: string,
    ) => readonly [string, Result] | undefined;
};
