/**
 * The values that are read whole and not key by key. Primitives are listed because a branded one,
 * such as `string & { brand: "id" }`, counts as an object in a conditional type.
 */
export type KeptWholeType =
    | string
    | number
    | boolean
    | bigint
    | symbol
    | readonly unknown[]
    | Date
    | RegExp
    | ReadonlyMap<unknown, unknown>
    | ReadonlySet<unknown>
    | ArrayBufferView
    | ((...values: never[]) => unknown);
