import type { IterateeType } from "./iteratee.type.js";

/** Sort direction for one key. */
export type DirectionType = "ascending" | "descending";

/**
 * One sort key.
 *
 * A property key or function uses the call-level direction, locale, numeric
 * mode, sensitivity, and null placement. An object overrides those for this
 * key only.
 */
export type SortKeyType<Item> =
    | IterateeType<Item>
    | {
          /** Property key or function that produces this key's value. */
          by: IterateeType<Item>;
          /**
           * Direction for this key.
           * @defaultValue the call-level direction, or "ascending"
           */
          direction?: DirectionType;
          /**
           * BCP 47 language tag or list for this key.
           * @defaultValue the call-level locale, or the runtime locale
           */
          locale?: string | readonly string[];
          /**
           * When true, number-like parts of strings compare as numbers.
           * @defaultValue the call-level `numeric`, or false
           */
          numeric?: boolean;
          /**
           * Collator sensitivity for this key.
           * @defaultValue the call-level sensitivity, or "variant"
           */
          sensitivity?: "base" | "accent" | "case" | "variant";
          /**
           * Where `null`, `undefined`, `NaN`, and invalid-date keys go.
           * @defaultValue the call-level `nulls`, or "last"
           */
          nulls?: "first" | "last";
      };
