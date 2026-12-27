import type { ExceptType, KeysOfUnionType } from "../types/keys.type.js";
import type { Simplify } from "../simplify/simplify.type.js";

/**
 * Makes the named keys optional.
 *
 * A union is changed member by member, so a discriminated union keeps its
 * members apart; a member with none of the keys stays. `readonly` and index
 * signatures stay.
 *
 * @example
 * type NewUser = PartialBy<{ id: number; name: string }, "id">;
 * // { name: string; id?: number }
 *
 * @see {@link RequiredBy}
 * @see {@link DeepPartial}
 */
export type PartialBy<
    Shape,
    Keys extends keyof Shape | KeysOfUnionType<Shape>,
> = Shape extends unknown
    ? [Extract<Keys, keyof Shape>] extends [never]
        ? Simplify<Shape>
        : Simplify<
              ExceptType<Shape, Keys> & {
                  [
                      Key in keyof Shape as Key extends Keys ? Key : never
                  ]?: Shape[Key];
              }
          >
    : never;
