import type { RgbChannelsType } from "../types/color.type.js";
import type {
    ColorSpaceType,
    ColorSpaceValuesType,
} from "../types/color-space.type.js";
import { hslToRgb, hsvToRgb, rgbToHsl, rgbToHsv } from "./hsl.util.js";
import { mapOklabToSrgb } from "./gamut.util.js";
import { fromOklch, toOklch } from "./oklch.util.js";
import { toSrgbChannels } from "./read-oklab.util.js";
import type { ReadColorType } from "./read-oklab.util.js";

/**
 * Writes an OKLab color as the values of a color space. `rgb`, `hsl` and
 * `hsv` can only hold sRGB, so a color outside it is gamut mapped first.
 */
export function toColorSpace<Space extends ColorSpaceType>(
    color: ReadColorType,
    space: Space,
): ColorSpaceValuesType[Space] {
    const { alpha } = color;
    let values: ColorSpaceValuesType[ColorSpaceType];
    if (space === "oklab") {
        values = { lightness: color.lightness, a: color.a, b: color.b, alpha };
    } else if (space === "oklch") {
        values = { ...toOklch(color), alpha };
    } else {
        const rgb = toSrgbChannels(color);
        if (space === "hsl") values = { ...rgbToHsl(rgb), alpha };
        else if (space === "hsv") values = { ...rgbToHsv(rgb), alpha };
        else values = { ...rgb, alpha };
    }

    return values as ColorSpaceValuesType[Space];
}

/**
 * Turns the values of a color space, in their ranges, into sRGB channels. HSL
 * and HSV convert directly, not through OKLab, so no drift comes in.
 */
export function colorSpaceToSrgb(
    values: ColorSpaceValuesType[ColorSpaceType],
    space: ColorSpaceType,
): RgbChannelsType {
    if (space === "hsl") {
        return hslToRgb(values as ColorSpaceValuesType["hsl"]);
    }
    if (space === "hsv") {
        return hsvToRgb(values as ColorSpaceValuesType["hsv"]);
    }
    if (space === "rgb") {
        const { red, green, blue } = values as ColorSpaceValuesType["rgb"];

        return { red, green, blue };
    }

    const oklab =
        space === "oklab"
            ? (values as ColorSpaceValuesType["oklab"])
            : fromOklch(values as ColorSpaceValuesType["oklch"]);

    return mapOklabToSrgb(oklab);
}
