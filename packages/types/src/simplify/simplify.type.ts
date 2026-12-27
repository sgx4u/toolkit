import type { IsBuiltInType } from "../types/built-in.type.js";

/**
 * Writes an object type as one flat object, so an editor hover shows its
 * properties.
 *
 * Intersections are merged. Modifiers, index signatures, arrays and tuples
 * stay. Only the first level changes. A union is flattened member by member.
 * Primitives, functions, dates and other built-ins stay as they are. A class
 * instance keeps only its public members.
 *
 * @example
 * type User = Simplify<{ id: number } & { name?: string }>;
 * // { id: number; name?: string }
 *
 * @see {@link Merge}
 */
export type Simplify<Shape> = Shape extends unknown
    ? IsBuiltInType<Shape> extends true
        ? Shape
        : Shape extends object
          ? { [Key in keyof Shape]: Shape[Key] } & {}
          : Shape
    : never;
