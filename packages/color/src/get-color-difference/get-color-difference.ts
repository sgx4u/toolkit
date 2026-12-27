import { ciede2000 } from "../utils/ciede2000.util.js";
import { srgbToLab } from "../utils/lab.util.js";
import { readColor } from "../utils/read-color.util.js";
import type { GetColorDifferenceArgumentsType } from "./get-color-difference.type.js";

/**
 * Returns the CIEDE2000 difference of two colors.
 *
 * The colors are read as sRGB, converted to CIE L*a*b* under D65, and
 * compared with the CIEDE2000 formula and kL = kC = kH = 1. The result is 0
 * for a color on itself and is not rounded. Alpha plays no part, so two
 * colors that differ only in opacity give 0. The order of the two colors
 * does not change the result. A string that is not a color gives
 * `undefined`. The input is not changed.
 *
 * @example
 * getColorDifference({ first: "black", second: "black" }) // 0
 * getColorDifference({ first: "red", second: "blue" }) // 52.88...
 * getColorDifference({ first: "nope", second: "white" }) // undefined
 * @see {@link parseColor} Reads a color string into channels.
 * @see {@link findConfusableColors} Lists palette pairs whose difference is small.
 */
export function getColorDifference({
    first,
    second,
}: GetColorDifferenceArgumentsType): number | undefined {
    const firstChannels = readColor(first);
    const secondChannels = readColor(second);
    if (!firstChannels || !secondChannels) return undefined;

    return ciede2000(srgbToLab(firstChannels), srgbToLab(secondChannels));
}
