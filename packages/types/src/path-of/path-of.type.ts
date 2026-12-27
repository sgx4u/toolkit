import type { ClosedType, IsOpaqueClassType } from "../types/built-in.type.js";

/**
 * The paths that `getPath` of `@sgx4u/object` can read in an object,
 * such as `"user.tags[0]"`.
 *
 * Array items are written in brackets, as `formatObjectPath` writes them. A
 * path has at most 6 keys. A type with eight or more properties of its own type
 * slows the compiler down, and about ten give too many paths for it. A key that
 * holds `.`, `[` or `]`, an empty key and a symbol key have no path. Functions,
 * dates, maps, sets and the other built-ins have no paths inside them; an
 * `Error` is the exception and gives paths such as `name` and `message`. An
 * index signature accepts any text. A union gives the paths of every member. A
 * type cannot tell a class instance from a plain object, so a method or a
 * getter of a class has a path, though `getPath` reads only own properties.
 *
 * @example
 * type Path = PathOf<{ user: { name: string; tags: string[] } }>;
 * // "user" | "user.name" | "user.tags" | `user.tags[${number}]`
 *
 * @see {@link PathValue}
 */
export type PathOf<Shape> = Shape extends unknown
    ? // Its own conditional, so that a declaration file keeps its name.
      PathsType<Shape, []>
    : never;

/** The paths of one value, down to 6 keys. */
type PathsType<Value, Depth extends 0[]> = 0 extends 1 & Value
    ? string
    : Depth["length"] extends 6
      ? never
      : Value extends ClosedType
        ? never
        : IsOpaqueClassType<Value> extends true
          ? never
          : Value extends readonly unknown[]
            ? number extends Value["length"]
                ? | `[${number}]`
                  | `[${number}]${NextPathType<Value[number], [...Depth, 0]>}`
                : {
                      [Index in keyof Value]-?: Index extends `${number}`
                          ? | `[${Index}]`
                            | `[${Index}]${NextPathType<Value[Index], [...Depth, 0]>}`
                          : never;
                  }[number]
            : {
                  [Key in keyof Value]-?: Key extends string | number
                      ? `${Key}` extends UnwritableKeyType
                          ? never
                          : | `${Key}`
                            | `${Key}${NextPathType<Value[Key], [...Depth, 0]>}`
                      : never;
              }[keyof Value];

/**
 * What follows a key: an index in brackets, or a dot and a key. Both may
 * follow a value typed `any` or an index signature.
 */
type NextPathType<Value, Depth extends 0[]> =
    PathsType<Value, Depth> extends infer Path
        ? string extends Path
            ? `.${string}` | `[${string}`
            : Path extends `[${string}`
              ? Path
              : Path extends string
                ? `.${Path}`
                : never
        : never;

/** A key that path text cannot write, because it splits or vanishes. */
type UnwritableKeyType =
    "" | `${string}.${string}` | `${string}[${string}` | `${string}]${string}`;
