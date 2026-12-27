/** Arguments of `fitDimensions`. */
export type FitDimensionsArgumentsType = {
    /** The width of the picture or video, above 0. */
    width: number;
    /** The height of the picture or video, above 0. */
    height: number;
    /** The width of the box, above 0. Leave it out for no limit. */
    boxWidth?: number;
    /** The height of the box, above 0. Leave it out for no limit. */
    boxHeight?: number;
    /**
     * `"contain"` stays inside the box. `"cover"` fills it, so one side may be
     * longer than the box and is cut by whoever draws it.
     *
     * @defaultValue "contain"
     */
    fit?: "contain" | "cover";
    /**
     * Whether a picture smaller than the box is made larger.
     *
     * @defaultValue false
     */
    isEnlarging?: boolean;
};

/** A width and a height in whole pixels. */
export type FittedDimensionsType = {
    /** The width in whole pixels, at least 1. */
    width: number;
    /** The height in whole pixels, at least 1. */
    height: number;
};
