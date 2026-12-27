import type { NumberSelectorType } from "./number-selector.type.js";

/**
 * Where a function reads its numbers from: an array of numbers, or an array of
 * any items with a `by` that reads one number from each.
 *
 * An array whose items are not numbers needs `by`, and `by` reads a number, so
 * a call that would do arithmetic on other values does not compile.
 *
 * @decision An array that is not numbers needs `by`, and a call without it is a compile error.
 */
export type NumberSourceType<Item> =
    | {
          /** The numbers to read. */
          array: readonly number[];
          by?: undefined;
      }
    | {
          /** Items that `by` reads one number from. */
          // Only the conditional type lets TypeScript find `Item` when a whole
          // `NumberSourceType` is passed on: it then does not read the numbers
          // of the other branch as items.
          array: ReadonlyArray<Item extends unknown ? Item : never>;
          /**
           * Key of a number property, or a function that reads the number from
           * an item.
           */
          by: NumberSelectorType<Item>;
      };
