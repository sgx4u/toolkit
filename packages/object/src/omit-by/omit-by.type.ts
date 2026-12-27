import type { KeyedValueType } from "../types/keyed-value.type.js";

/** The arguments of `omitBy` for the top level only. */
export type OmitByShallowArgumentsType<Source extends object> = {
    /** The object to copy from. */
    object: Source;
    /** Returns `true` for an entry the function removes. */
    predicate: (value: KeyedValueType<Source>, key: string) => boolean;
    /**
     * Whether entries of nested plain objects, also inside arrays, are removed too.
     *
     * @defaultValue `false`
     */
    deep?: false;
};

/**
 * The arguments of `omitBy` with `deep`. The predicate also sees nested entries, so its value is
 * `unknown`.
 */
export type OmitByDeepArgumentsType<Source extends object> = {
    /** The object to copy from. */
    object: Source;
    /** Returns `true` for an entry the function removes, at any level. */
    predicate: (value: unknown, key: string) => boolean;
    /** Whether entries of nested plain objects, also inside arrays, are removed too. */
    deep: boolean;
};

/** The arguments of `omitBy`. */
export type OmitByArgumentsType<Source extends object> =
    OmitByShallowArgumentsType<Source> | OmitByDeepArgumentsType<Source>;
