import type { NumberSourceType } from "../types/number-source.type.js";

/** Set exactly one of `binCount` and `binWidth`. */
export type BinItemsArgumentsType<Item> = BinItemsRangeType<Item> &
    (
        | {
              /** How many equal-width bins to build, a positive integer. */
              binCount: number;
              binWidth?: never;
          }
        | {
              binCount?: never;
              /** Width of every bin, a positive number. */
              binWidth: number;
          }
    );

/** The fields of {@link BinItemsArgumentsType} besides the bin size. */
type BinItemsRangeType<Item> = NumberSourceType<Item> & {
    /**
     * Left edge of the first bin.
     *
     * @defaultValue The smallest value.
     */
    start?: number;
    /**
     * Right edge of the last bin, which includes it.
     *
     * @defaultValue The largest value.
     */
    end?: number;
};

/**
 * One histogram bin. Every bin except the last holds `start <= value < end`;
 * the last also holds `value === end`.
 */
export type HistogramBinType<Item> = {
    /** Left edge of the bin, inclusive. */
    start: number;
    /** Right edge of the bin, exclusive except on the last bin. */
    end: number;
    /** How many items fell in the bin. */
    count: number;
    /** The items that fell in the bin, in array order. */
    items: Item[];
};
