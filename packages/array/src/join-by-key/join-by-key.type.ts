import type { IterateeType } from "../types/iteratee.type.js";

/** Which unmatched items a join keeps. */
export type JoinKindType = "inner" | "left" | "right" | "full";

/**
 * One joined pair. `undefined` appears only on the side that `kind` allows to
 * miss.
 */
export type JoinByKeyPairType<
    Left,
    Right,
    Kind extends JoinKindType = "inner",
> = Kind extends "left"
    ? { left: Left; right: Right | undefined }
    : Kind extends "right"
      ? { left: Left | undefined; right: Right }
      : Kind extends "full"
        ? { left: Left | undefined; right: Right | undefined }
        : { left: Left; right: Right };

/** A key for both sides, or one key for each side. */
type JoinByKeyKeysType<Left, Right> =
    | {
          /**
           * Shared key for both sides: a property key, or a function of the
           * item, its index and its own array. Keys compare with
           * SameValueZero, and `null` and `undefined` match nothing. When
           * `leftBy` or `rightBy` is set, that side uses it instead.
           */
          by:
              | PropertyKey
              | ((
                    item: Left | Right,
                    index: number,
                    array: readonly (Left | Right)[],
                ) => unknown);
          /** Key of a left item. When omitted, `by` is used. */
          leftBy?: IterateeType<Left>;
          /** Key of a right item. When omitted, `by` is used. */
          rightBy?: IterateeType<Right>;
      }
    | {
          by?: undefined;
          /** Key of a left item. Required when `by` is omitted. */
          leftBy: IterateeType<Left>;
          /** Key of a right item. Required when `by` is omitted. */
          rightBy: IterateeType<Right>;
      };

export type JoinByKeyArgumentsType<
    Left,
    Right,
    Kind extends JoinKindType = JoinKindType,
> = {
    /** Left items. The array is not mutated. */
    left: readonly Left[];
    /** Right items. The array is not mutated. */
    right: readonly Right[];
    /**
     * Which pairs to keep. `"inner"` keeps only matches, `"left"` keeps every
     * left item, `"right"` keeps every right item, and `"full"` keeps both.
     *
     * @defaultValue `"inner"`
     */
    kind?: Kind;
} & JoinByKeyKeysType<Left, Right>;
