import type { StringUnitType } from "../types/string-unit.type.js";

export type SplitByRangesArgumentsType<
    Range extends { start: number; end: number },
> = {
    /** The text this function reads. */
    text: string;
    /**
     * The places to mark, in any order. Each covers the units from `start` up
     * to but not including `end`, read as `slice` reads them: a negative
     * index counts from the end, `NaN` is `0`, a fraction is cut to a whole
     * number and an index past the end is the end. A range that is then empty
     * or reversed is left out. Other fields, such as an `id`, stay on the
     * range.
     */
    ranges: readonly Range[];
    /**
     * The unit `start` and `end` count. The default is what `indexOf` and the
     * `index` of a regular expression match give. Positions counted in Python
     * are `"codePoint"`.
     *
     * @defaultValue `"codeUnit"`
     */
    unit?: StringUnitType;
};

/** One run of the original text with the ranges over it. */
export type SplitByRangesPartType<
    Range extends { start: number; end: number },
> = {
    /** The text of the run, taken from the input. */
    text: string;
    /**
     * The ranges that cover the run, in the order they were given. These are
     * the given objects, so their `start` and `end` are as passed in. An empty
     * list means the run is unmarked.
     */
    ranges: Range[];
};
