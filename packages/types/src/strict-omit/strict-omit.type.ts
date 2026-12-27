import type { DistributiveOmit } from "../distributive-omit/distributive-omit.type.js";
import type { KeysOfUnionType } from "../types/keys.type.js";

/**
 * `Omit` that only accepts keys the type has, so a misspelt or renamed key is
 * an error.
 *
 * A union is changed member by member, and a key of any member is accepted. A
 * member with none of the keys stays. Modifiers and index signatures stay.
 *
 * @example
 * type PublicUser = StrictOmit<{ id: number; password: string }, "password">;
 * // { id: number }
 *
 * @see {@link DistributiveOmit}
 */
export type StrictOmit<
    Shape,
    Keys extends keyof Shape | KeysOfUnionType<Shape>,
> = DistributiveOmit<Shape, Keys>;
