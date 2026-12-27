import type { ColorInputType } from "../types/color.type.js";

/** The background `getMostReadableColor` reads on, and the colors it chooses from. */
export type GetMostReadableColorArgumentsType<
    Candidate extends ColorInputType = string,
> = {
    /**
     * The color behind the text. One that is partly see-through has no
     * answer, because what shows through it is unknown.
     */
    background: ColorInputType;

    /**
     * The colors to choose from. One that is partly see-through is first
     * blended over `background`. A string that is not a color leaves the
     * choice without an answer.
     *
     * @defaultValue ["#000000", "#ffffff"]
     */
    candidates?: readonly Candidate[] | undefined;
};
