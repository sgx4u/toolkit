import type { IsBuiltInType } from "../types/built-in.type.js";
import type { KeysOfUnionType } from "../types/keys.type.js";
import type { Simplify } from "../simplify/simplify.type.js";

/**
 * `Pick` applied to each member of a union.
 *
 * A key of any member is accepted. A member keeps the named keys it has.
 * Primitives and built-ins with none of them stay. Modifiers stay.
 *
 * @example
 * type Event =
 *     | { type: "click"; x: number; at: Date }
 *     | { type: "key"; key: string; at: Date };
 * type Summary = DistributivePick<Event, "type" | "x" | "key">;
 * // { type: "click"; x: number } | { type: "key"; key: string }
 *
 * @see {@link DistributiveOmit}
 */
export type DistributivePick<
    Shape,
    Keys extends keyof Shape | KeysOfUnionType<Shape>,
> = Shape extends unknown
    ? DistributivePickMemberType<Shape, Extract<Keys, keyof Shape>>
    : never;

/**
 * One member of a union. The two halves are apart, so that TypeScript still
 * reads the picked keys inside a generic function.
 */
type DistributivePickMemberType<Shape, Keys extends keyof Shape> =
    | { [Found in Keys]-?: Simplify<Pick<Shape, Keys>> }[Keys]
    | ([Keys] extends [never] ? NoneOfKeysType<Shape> : never);

/** A member without any of the keys: nothing is picked from an object. */
type NoneOfKeysType<Shape> = Shape extends object
    ? IsBuiltInType<Shape> extends true
        ? Shape
        : Record<never, never>
    : Shape;
