import { parseColor } from "../parse-color/parse-color.js";
import type { ColorInputType, RgbColorType } from "../types/color.type.js";

/** Reads a color argument into channels with an `alpha`: `undefined` for a string `parseColor` cannot read. */
export function readColor(
    color: ColorInputType,
): Required<RgbColorType> | undefined {
    if (typeof color === "string") return parseColor(color);

    return { ...color, alpha: color.alpha ?? 1 };
}
