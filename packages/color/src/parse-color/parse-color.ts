import type { RgbColorType } from "../types/color.type.js";
import { readColorText } from "../utils/read-color-text.util.js";

/**
 * Parses a CSS color into sRGB channels from 0 to 255 and an alpha from 0 to 1.
 *
 * It reads `#rgb`, `#rgba`, `#rrggbb` and `#rrggbbaa`, the 148 CSS color names
 * and `transparent` without regard to case, `rgb()`, `rgba()`, `hsl()` and
 * `hsla()` in comma or space syntax, and `oklch()` and `oklab()` in space
 * syntax. A function name is read without regard to case. A comma inside
 * `oklch()` or `oklab()` makes the string not a color.
 *
 * Channels are not rounded to whole numbers. An `rgb()` channel, an alpha, an
 * `hsl()` saturation or lightness, or an OK lightness outside its range is
 * clamped to the range, so `hsl(0 200% 25%)` is `hsl(0 100% 25%)`. A negative
 * `oklch()` chroma counts as 0. A percentage is read as in CSS: `100%` is 255
 * for an `rgb()` channel, 1 for an alpha or an OK lightness, and 0.4 for an OK
 * chroma, `a` or `b`. A hue takes a number or a `deg`, `rad`, `grad` or `turn`
 * unit, and wraps. In comma syntax the three `rgb()` channels are all numbers
 * or all percentages, and `hsl()` saturation and lightness are percentages. A
 * number has no decimal point without a digit after it, so `5.` is not a
 * number.
 *
 * A color outside the sRGB range, which `oklch()` and `oklab()` can give, has
 * each channel clipped to 0 or 255; no gamut mapping runs. Only the five CSS
 * whitespace characters count as whitespace, and a string with any other
 * character outside printable ASCII is not a color.
 *
 * It never throws. `currentcolor`, system colors, `hwb()`, `lab()`, `lch()`,
 * `color()` and the keyword `none` are not read. A number past the JavaScript
 * number range, such as `1e309`, and a conversion that overflows to a channel
 * that is not a number are not read either.
 *
 * @returns The channels and the alpha, or `undefined` when `value` is not a
 * supported color.
 * @example
 * parseColor("#f00") // { red: 255, green: 0, blue: 0, alpha: 1 }
 * parseColor("rebeccapurple") // { red: 102, green: 51, blue: 153, alpha: 1 }
 * parseColor("rgb(0 0 255 / 50%)") // { red: 0, green: 0, blue: 255, alpha: 0.5 }
 * parseColor("hsl(120deg, 100%, 50%)") // { red: 0, green: 255, blue: 0, alpha: 1 }
 * parseColor("oklch(0 0 0)") // { red: 0, green: 0, blue: 0, alpha: 1 }
 * parseColor("currentcolor") // undefined
 * @see {@link simulateColorBlindness} Gives a color as a color vision deficiency sees it.
 * @see {@link getColorDifference} Gives the CIEDE2000 difference of two colors.
 * @see {@link formatColor} Writes a color as CSS text.
 * @see {@link convertColor} Reads a color without clipping it to sRGB.
 * @see {@link clampToGamut} Keeps the hue of a color outside sRGB.
 */
export function parseColor(value: string): Required<RgbColorType> | undefined {
    const color = readColorText(value);
    if (color === undefined) return undefined;

    const { red, green, blue, alpha } = color;

    return { red, green, blue, alpha };
}
