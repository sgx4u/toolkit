import type { KeptWholeType } from "../types/kept-whole.type.js";

/** A function for each key to change, nested like the plain objects of the object. */
export type EvolveRulesType<Source> = {
    readonly [Key in keyof Source]?: NonNullable<
        Source[Key]
    > extends KeptWholeType
        ? (value: Source[Key]) => Source[Key]
        : NonNullable<Source[Key]> extends object
          ? | ((value: Source[Key]) => Source[Key])
            | EvolveRulesType<NonNullable<Source[Key]>>
          : (value: Source[Key]) => Source[Key];
};

/** The arguments of `evolve`. */
export type EvolveArgumentsType<Source extends object> = {
    /** The object to copy. */
    object: Source;
    /** What to do with each key. A key without a rule is kept as it is. */
    rules: EvolveRulesType<Source>;
};
