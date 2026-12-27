import type {
    ColorSpaceType,
    ColorSpaceValuesType,
} from "../types/color-space.type.js";
import { toColorSpace } from "../utils/color-space.util.js";
import { readOklabColor } from "../utils/read-oklab.util.js";
import type { ConvertColorArgumentsType } from "./convert-color.type.js";

/**
 * Returns the values of a color in another color space.
 *
 * The values are not rounded to whole numbers, and alpha is kept. `oklab` and
 * `oklch` hold any color, so a color outside sRGB keeps its values there.
 * `rgb`, `hsl` and `hsv` hold only sRGB, so such a color is first brought
 * inside as `clampToGamut` does. A gray has hue 0. A string that is not a
 * color gives `undefined`. The input is not changed.
 *
 * @example
 * convertColor({ color: "#ff0000", space: "hsl" })
 * // { hue: 0, saturation: 100, lightness: 50, alpha: 1 }
 * @example
 * convertColor({ color: "rgb(51 102 153)", space: "hsv" })
 * // { hue: 210, saturation: 66.66..., value: 60, alpha: 1 }
 * @example
 * convertColor({ color: "red", space: "oklch" })
 * // { lightness: 0.6279..., chroma: 0.2576..., hue: 29.23..., alpha: 1 }
 * @see {@link createColorFromValues} Makes a color from these values.
 * @see {@link formatColor} Writes a color as CSS text.
 * @see {@link setColorChannel} Changes one of these values.
 * @see {@link isInGamut} Tells whether a color fits in sRGB.
 */
export function convertColor<Space extends ColorSpaceType>({
    color,
    space,
}: ConvertColorArgumentsType<Space>): ColorSpaceValuesType[Space] | undefined {
    const source = readOklabColor(color);

    return source && toColorSpace(source, space);
}
