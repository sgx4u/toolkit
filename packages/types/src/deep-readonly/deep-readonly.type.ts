import type {
    IsBuiltInType,
    IsOpaqueClassType,
} from "../types/built-in.type.js";

/**
 * Makes every nested property read-only.
 *
 * It goes through objects, arrays, tuples, maps and sets, down to 20 levels;
 * deeper values stay as they are. A `Map` becomes a `ReadonlyMap` and a `Set`
 * a `ReadonlySet`. Map keys stay. Primitives, functions, dates and the other
 * built-ins the package README lists stay as they are. A plain object with
 * `name`, `message` and `stack` is data; only a value typed exactly `Error`
 * stays whole. A union is changed member by member.
 *
 * @example
 * type Frozen = DeepReadonly<{ tags: string[] }>;
 * // { readonly tags: readonly string[] }
 *
 * @see {@link DeepPartial}
 * @see {@link Writable}
 */
export type DeepReadonly<Shape> = Shape extends unknown
    ? // Its own conditional, so that a declaration file keeps its name.
      DeepReadonlyLevelType<Shape, []>
    : never;

/** One level of `DeepReadonly`. */
type DeepReadonlyLevelType<Shape, Depth extends 0[]> = 0 extends 1 & Shape
    ? Shape
    : Depth["length"] extends 20
      ? Shape
      : // Before maps and sets: `URLSearchParams` has the shape of a map.
        Shape extends unknown // each member of a union by itself
        ? IsOpaqueClassType<Shape> extends true
            ? Shape
            : Shape extends ReadonlyMap<infer Key, infer Value>
              ? ReadonlyMap<Key, DeepReadonlyLevelType<Value, [...Depth, 0]>>
              : Shape extends ReadonlySet<infer Item>
                ? ReadonlySet<DeepReadonlyLevelType<Item, [...Depth, 0]>>
                : IsBuiltInType<Shape> extends true
                  ? Shape
                  : Shape extends object
                    ? {
                          readonly [Key in keyof Shape]: DeepReadonlyLevelType<
                              Shape[Key],
                              [...Depth, 0]
                          >;
                      }
                    : Shape
        : never;
