/**
 * `true` for `any`, `false` for every other type, `unknown` and `never`
 * included.
 *
 * @example
 * type Loose = IsAny<any>;
 * // true
 *
 * @see {@link IsNever}
 * @see {@link IsEqual}
 */
export type IsAny<Value> = 0 extends 1 & Value ? true : false;
