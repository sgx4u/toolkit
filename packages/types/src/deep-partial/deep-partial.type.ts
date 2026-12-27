import type {
    IsBuiltInType,
    IsOpaqueClassType,
} from "../types/built-in.type.js";

/**
 * Makes every nested property optional.
 *
 * It goes through objects, arrays, tuples, maps and sets, down to 20 levels;
 * deeper values stay as they are. Array items are made partial but not
 * optional. Map keys stay. Primitives, functions, dates and the other
 * built-ins the package README lists stay as they are. A plain object with
 * `name`, `message` and `stack` is data; only a value typed exactly `Error`
 * stays whole. A union is changed member by member.
 *
 * @example
 * type Patch = DeepPartial<{ server: { port: number; tags: string[] } }>;
 * // { server?: { port?: number; tags?: string[] } }
 *
 * @see {@link DeepReadonly}
 * @see {@link PartialBy}
 */
export type DeepPartial<Shape> = Shape extends unknown
    ? // Its own conditional, so that a declaration file keeps its name.
      DeepPartialLevelType<Shape, []>
    : never;

/** One level of `DeepPartial`. */
type DeepPartialLevelType<Shape, Depth extends 0[]> = 0 extends 1 & Shape
    ? Shape
    : Depth["length"] extends 20
      ? Shape
      : // Before maps and sets: `URLSearchParams` has the shape of a map.
        Shape extends unknown // each member of a union by itself
        ? IsOpaqueClassType<Shape> extends true
            ? Shape
            : Shape extends Map<infer Key, infer Value>
              ? Map<Key, DeepPartialLevelType<Value, [...Depth, 0]>>
              : Shape extends ReadonlyMap<infer Key, infer Value>
                ? ReadonlyMap<Key, DeepPartialLevelType<Value, [...Depth, 0]>>
                : Shape extends Set<infer Item>
                  ? Set<DeepPartialLevelType<Item, [...Depth, 0]>>
                  : Shape extends ReadonlySet<infer Item>
                    ? ReadonlySet<DeepPartialLevelType<Item, [...Depth, 0]>>
                    : IsBuiltInType<Shape> extends true
                      ? Shape
                      : Shape extends readonly unknown[]
                        ? {
                              [Index in keyof Shape]: DeepPartialLevelType<
                                  Shape[Index],
                                  [...Depth, 0]
                              >;
                          }
                        : Shape extends object
                          ? {
                                [Key in keyof Shape]?: DeepPartialLevelType<
                                    Shape[Key],
                                    [...Depth, 0]
                                >;
                            }
                          : Shape
        : never;
