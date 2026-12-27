import type { ExceptType } from "../types/keys.type.js";
import type { Simplify } from "../simplify/simplify.type.js";

/**
 * `Omit` applied to each member of a union, so a discriminated union keeps its
 * members apart.
 *
 * Any key is accepted, as in `Omit`. Modifiers and index signatures stay.
 *
 * @example
 * type Shape =
 *     | { kind: "circle"; id: string; radius: number }
 *     | { kind: "square"; id: string; side: number };
 * type NewShape = DistributiveOmit<Shape, "id">;
 * // { kind: "circle"; radius: number } | { kind: "square"; side: number }
 *
 * @see {@link DistributivePick}
 * @see {@link StrictOmit}
 */
export type DistributiveOmit<
    Shape,
    Keys extends PropertyKey,
> = Shape extends unknown
    ? // Either side may be the wider one: a key of an index signature, or a
      // pattern of keys.
      [Extract<Keys, keyof Shape> | Extract<keyof Shape, Keys>] extends [never]
        ? Simplify<Shape>
        : Simplify<ExceptType<Shape, Keys>>
    : never;
