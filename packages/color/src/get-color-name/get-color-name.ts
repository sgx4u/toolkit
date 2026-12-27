import { namedColorByName } from "../data/named-colors.data.js";
import type { ColorInputType } from "../types/color.type.js";
import { ciede2000 } from "../utils/ciede2000.util.js";
import { srgbToLab } from "../utils/lab.util.js";
import { readOklabColor, toSrgbChannels } from "../utils/read-oklab.util.js";

/**
 * Returns the name of the CSS named color nearest to a color.
 *
 * Nearest is the smallest CIEDE2000 difference, so the name is the one that
 * looks closest. It is one of the 148 CSS names; where two names are the
 * same color, such as `gray` and `grey` or `aqua` and `cyan`, the first in
 * alphabetical order is given. Alpha plays no part. A color outside sRGB is
 * first brought inside as `clampToGamut` does. A string that is not a color
 * gives `undefined`.
 *
 * @example
 * getColorName("#ff0000") // "red"
 * getColorName("#fe6347") // "tomato"
 * getColorName("#808080") // "gray"
 * @see {@link parseColor} Reads a name into channels.
 */
export function getColorName(color: ColorInputType): string | undefined {
    const source = readOklabColor(color);
    if (source === undefined) return undefined;

    const target = srgbToLab(toSrgbChannels(source));
    let nearest: string | undefined;
    let smallest = Number.POSITIVE_INFINITY;
    for (const [name, value] of Object.entries(namedColorByName)) {
        const named = srgbToLab({
            red: (value >> 16) & 255,
            green: (value >> 8) & 255,
            blue: value & 255,
        });
        const difference = ciede2000(target, named);
        if (difference < smallest) {
            nearest = name;
            smallest = difference;
        }
    }

    return nearest;
}
