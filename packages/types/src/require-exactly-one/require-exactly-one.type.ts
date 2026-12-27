import type {
    ExceptType,
    KeysOfUnionType,
    RuleKeysType,
} from "../types/keys.type.js";
import type { Simplify } from "../simplify/simplify.type.js";

/**
 * An object in which exactly one of the named keys is present.
 *
 * The other keys do not change. A union is changed member by member: each
 * member gets the rule for the named keys it has, and one with none of them
 * stays as it is. Without the second argument the optional keys of each member
 * count, or all its declared keys when none is optional; index signatures do
 * not count, and primitives, arrays and built-ins stay. A key that only an
 * index signature covers counts when it is named.
 *
 * @example
 * type Source = RequireExactlyOne<{ url?: string; file?: string }>;
 * const source: Source = { url: "a.png" }; // both keys are an error
 *
 * @see {@link RequireAtLeastOne}
 * @see {@link ExclusiveUnion}
 */
export type RequireExactlyOne<
    Shape,
    Keys extends keyof Shape | KeysOfUnionType<Shape> = never,
> = Shape extends unknown
    ? RequireExactlyOneMemberType<Shape, RuleKeysType<Shape, Keys>>
    : never;

/**
 * The rule for one member of a union. One with none of the keys stays. The two
 * halves are apart, so that TypeScript still reads a single named key as
 * required inside a generic function.
 */
type RequireExactlyOneMemberType<Shape, Keys extends PropertyKey> =
    | {
          [Key in Keys]-?: Simplify<
              ExceptType<Shape, Keys> &
                  Required<Pick<Shape, Key & keyof Shape>> &
                  Partial<Record<Exclude<Keys, Key>, never>>
          >;
      }[Keys]
    | ([Keys] extends [never] ? Simplify<Shape> : never);
