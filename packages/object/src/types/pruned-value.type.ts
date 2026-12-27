import type { KeptWholeType } from "./kept-whole.type.js";

/**
 * A value in which every nested key can be missing, as `omitBy`, `removeEmptyValues`, `pickPaths`
 * and `omitPaths` can leave it. Maps and sets stay whole, because those functions do not go into
 * them. `Gap` is added to array items, for a result whose arrays can have empty positions. The
 * fields of a class instance are marked optional too, although a nested instance can be kept whole.
 */
export type PrunedValueType<
    Value,
    Gap = never,
> = Value extends readonly unknown[]
    ? { [Index in keyof Value]: PrunedValueType<Value[Index], Gap> | Gap }
    : Value extends KeptWholeType
      ? Value
      : Value extends object
        ? { [Key in keyof Value]?: PrunedValueType<Value[Key], Gap> }
        : Value;
