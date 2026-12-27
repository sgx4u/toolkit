import type { PickByValue } from "../pick-by-value/pick-by-value.type.js";

/**
 * The keys whose value is assignable to a type.
 *
 * An optional property is judged by its value. A union gives the keys of
 * every member.
 *
 * @example
 * type TextKey = KeysOfType<{ id: number; name: string; note?: string }, string>;
 * // "name" | "note"
 *
 * @see {@link PickByValue}
 */
export type KeysOfType<Shape, Value> = Shape extends unknown
    ? // `keyof Shape` lets a generic function read the object with the key.
      keyof Shape & keyof PickByValue<Shape, Value>
    : never;
