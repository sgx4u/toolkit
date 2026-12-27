import type { IsBuiltInType } from "../types/built-in.type.js";
import type { KnownKeysType } from "../types/keys.type.js";
import type { Simplify } from "../simplify/simplify.type.js";

/**
 * A union in which an object may have the keys of one member only.
 *
 * TypeScript accepts keys of several members of a plain union. Here each
 * member forbids the keys that only other members declare. Shared keys stay
 * usable. Primitive, array and built-in members do not change.
 *
 * @example
 * type Action = ExclusiveUnion<{ href: string } | { onClick: () => void }>;
 * const link: Action = { href: "/" }; // href with onClick is an error
 *
 * @see {@link RequireExactlyOne}
 */
export type ExclusiveUnion<Union> = [Union] extends [unknown]
    ? // Its own conditional, so that a declaration file keeps its name.
      ExclusiveMemberType<Union, AllKeysType<Union>>
    : never;

/** Each member of the union, without the keys only other members declare. */
type ExclusiveMemberType<
    Union,
    Keys extends PropertyKey,
> = Union extends unknown
    ? IsBuiltInType<Union> extends true
        ? Union
        : Union extends readonly unknown[]
          ? Union
          : Union extends object
            ? Simplify<
                  Union &
                      Partial<
                          Record<Exclude<Keys, KnownKeysType<Union>>, never>
                      >
              >
            : Union
    : never;

/** The declared keys of every object of a union. An array has none here. */
type AllKeysType<Union> = Union extends unknown
    ? IsBuiltInType<Union> extends true
        ? never
        : Union extends readonly unknown[]
          ? never
          : KnownKeysType<Union>
    : never;
