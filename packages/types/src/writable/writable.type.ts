import type { IsBuiltInType } from "../types/built-in.type.js";

/**
 * Removes `readonly` from the properties of an object, an array or a tuple.
 *
 * Only the first level changes. Optional properties stay optional. A union is
 * changed member by member. Primitives, functions, dates and other built-ins
 * stay as they are, and so do `ReadonlyMap` and `ReadonlySet`.
 *
 * @example
 * type Draft = Writable<{ readonly id: number; readonly tags?: string[] }>;
 * // { id: number; tags?: string[] }
 *
 * @see {@link DeepReadonly}
 */
export type Writable<Shape> = Shape extends unknown
    ? IsBuiltInType<Shape> extends true
        ? Shape
        : Shape extends object
          ? { -readonly [Key in keyof Shape]: Shape[Key] }
          : Shape
    : never;
