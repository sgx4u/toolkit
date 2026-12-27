/**
 * `true` for `never`, `false` for every other type, `any` included.
 *
 * @example
 * type Empty = IsNever<"a" & "b">;
 * // true
 *
 * @see {@link IsAny}
 * @see {@link IsEqual}
 */
export type IsNever<Value> = [Value] extends [never] ? true : false;
