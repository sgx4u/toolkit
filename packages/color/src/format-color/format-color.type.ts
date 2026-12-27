import type { ColorInputType } from "../types/color.type.js";

/** A CSS color notation `formatColor` can write. */
export type ColorFormatType = "hex" | "rgb" | "hsl" | "oklch";

/** The color `formatColor` writes, and the notation it writes it in. */
export type FormatColorArgumentsType = {
    /**
     * The color to write. A string is read by `parseColor`. A string that is
     * not a color leaves the call without an answer. Alpha is kept.
     */
    color: ColorInputType;

    /**
     * The notation to write: `"hex"`, `"rgb"`, `"hsl"` or `"oklch"`.
     */
    format: ColorFormatType;
};
