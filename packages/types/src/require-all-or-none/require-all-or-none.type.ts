import type { ExceptType, KeysOfUnionType } from "../types/keys.type.js";
import type { Simplify } from "../simplify/simplify.type.js";

/**
 * An object in which the named keys are all present or all absent.
 *
 * The other keys do not change. A union is changed member by member: each
 * member gets the rule for the named keys it has, and one with none of them
 * stays as it is.
 *
 * @example
 * type Options = RequireAllOrNone<
 *     { host: string; user?: string; password?: string },
 *     "user" | "password"
 * >;
 * const options: Options = { host: "db" }; // a user alone is an error
 *
 * @see {@link RequireAtLeastOne}
 * @see {@link RequireExactlyOne}
 */
export type RequireAllOrNone<
    Shape,
    Keys extends keyof Shape | KeysOfUnionType<Shape>,
> = Shape extends unknown
    ? RequireAllOrNoneMemberType<Shape, Extract<Keys, keyof Shape>>
    : never;

/** The rule for one member of a union. One with none of the keys stays. */
type RequireAllOrNoneMemberType<Shape, Keys extends keyof Shape> = [
    Keys,
] extends [never]
    ? Simplify<Shape>
    : | Simplify<ExceptType<Shape, Keys> & Required<Pick<Shape, Keys>>>
      | Simplify<ExceptType<Shape, Keys> & Partial<Record<Keys, never>>>;
