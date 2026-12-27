import type { KeyedCopyType } from "../types/keyed-copy.type.js";

/** The arguments of `splitObject`. */
export type SplitObjectArgumentsType<
    Source extends object,
    Key extends keyof Source,
> = {
    /** The object to split. */
    object: Source;
    /** The keys that go into `picked`. */
    keys: readonly Key[];
};

/** The two parts `splitObject` returns. */
export type SplitObjectResultType<
    Source extends object,
    Key extends keyof Source,
> = {
    /** The listed keys. */
    picked: KeyedCopyType<Source, Pick<Source, Key>>;
    /** Every other string key. */
    omitted: KeyedCopyType<Source, Omit<Source, Key>>;
};
