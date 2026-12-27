import type { MoneyType } from "./money.type.js";

/**
 * A discount: a percentage of the price, with an optional `maximum`, or a fixed
 * amount.
 */
export type DiscountType =
    | {
          /** The percentage taken off, from 0 to 100: 15 is 15%. */
          percent: number;
          /**
           * The most the percentage takes off: 0 or more, in the currency of
           * the price. The percentage is rounded first, then limited. On a
           * discount of a whole order it limits the order, not each line.
           */
          maximum?: MoneyType;
          amount?: never;
      }
    | {
          /** The amount taken off: 0 or more, in the currency of the price. */
          amount: MoneyType;
          percent?: never;
          maximum?: never;
      };
