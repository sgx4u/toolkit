import type { RgbColorType } from "../types/color.type.js";
import { formatHex } from "../utils/display-color.util.js";
import { rgbToHsl } from "../utils/hsl.util.js";
import { srgbToOklab } from "../utils/oklab.util.js";
import { toOklch, wrapHue } from "../utils/oklch.util.js";
import { readColor } from "../utils/read-color.util.js";
import { clamp } from "../utils/srgb.util.js";
import type { FormatColorArgumentsType } from "./format-color.type.js";

/** Decimals kept on an `hsl()` hue, saturation and lightness; enough for every 8-bit color to read back. */
const hslDecimalCount = 1;

/** Decimals kept on an `oklch()` lightness, chroma and hue; enough for every 8-bit color to read back. */
const oklchDecimalCount = 5;

/** Decimals kept on an alpha written in `rgb()`, `hsl()` or `oklch()`. */
const alphaDecimalCount = 4;

/**
 * Writes a color as CSS text.
 *
 * A channel of a color object below 0 or above 255, or an alpha below 0 or
 * above 1, is first clipped to that range. The channels are then rounded to
 * 8-bit, so `parseColor` of the result reads back the same 8-bit red, green and
 * blue. Hex is lowercase `#rrggbb`, or `#rrggbbaa` when the alpha is below 1,
 * with the alpha rounded to 8-bit as well. `rgb()`, `hsl()` and `oklch()` use
 * the modern space-separated syntax, and add ` / alpha` only when the alpha is
 * below 1. An `hsl()` hue, saturation and lightness keep 1 decimal; an
 * `oklch()` lightness, chroma and hue keep 5. Trailing zeros are dropped. A
 * gray has hue 0 in `hsl()` and `oklch()`: CSS also accepts `none`, but 0 is
 * accepted everywhere. A string that is not a color gives `undefined`. The
 * input is not changed.
 *
 * @example
 * formatColor({ color: "red", format: "hex" }) // "#ff0000"
 * formatColor({ color: "rgb(0 0 255 / 50%)", format: "hex" }) // "#0000ff80"
 * formatColor({ color: "#336699", format: "rgb" }) // "rgb(51 102 153)"
 * formatColor({ color: "white", format: "hsl" }) // "hsl(0 0% 100%)"
 * formatColor({ color: "black", format: "oklch" }) // "oklch(0 0 0)"
 * formatColor({ color: "not a color", format: "hex" }) // undefined
 * @see {@link parseColor} Reads the text this function writes.
 * @see {@link blendColors} Gives a solid color object that can then be written.
 * @see {@link convertColor} Gives the values of a color as numbers.
 */
export function formatColor({
    color,
    format,
}: FormatColorArgumentsType): string | undefined {
    const channels = readColor(color);
    if (!channels) return undefined;

    const rounded = {
        red: Math.round(clamp(channels.red, 0, 255)),
        green: Math.round(clamp(channels.green, 0, 255)),
        blue: Math.round(clamp(channels.blue, 0, 255)),
        alpha: clamp(channels.alpha, 0, 1),
    };

    if (format === "hex") return formatHexColor(rounded);
    if (format === "rgb") return formatRgbColor(rounded);
    if (format === "hsl") return formatHslColor(rounded);

    return formatOklchColor(rounded);
}

/** Writes a color as `#rrggbb`, or as `#rrggbbaa` when the alpha is below 1. */
function formatHexColor(color: Required<RgbColorType>): string {
    const rgb = formatHex(color);
    if (color.alpha >= 1) return rgb;

    const alpha = Math.round(color.alpha * 255)
        .toString(16)
        .padStart(2, "0");

    return `${rgb}${alpha}`;
}

/** Writes a color as `rgb(r g b)`, with ` / alpha` when the alpha is below 1. */
function formatRgbColor(color: Required<RgbColorType>): string {
    return `rgb(${color.red} ${color.green} ${color.blue}${formatAlphaSuffix(color.alpha)})`;
}

/** Writes a color as `hsl(h s% l%)`, with ` / alpha` when the alpha is below 1. */
function formatHslColor(color: Required<RgbColorType>): string {
    const values = rgbToHsl(color);
    const hue = wrapHue(roundTo(values.hue, hslDecimalCount));
    const saturation = roundTo(values.saturation, hslDecimalCount);
    const lightness = roundTo(values.lightness, hslDecimalCount);

    return `hsl(${hue} ${saturation}% ${lightness}%${formatAlphaSuffix(color.alpha)})`;
}

/** Writes a color as `oklch(l c h)`, with ` / alpha` when the alpha is below 1. */
function formatOklchColor(color: Required<RgbColorType>): string {
    const values = toOklch(srgbToOklab(color));
    const lightness = roundTo(values.lightness, oklchDecimalCount);
    const chroma = roundTo(values.chroma, oklchDecimalCount);
    const hue = wrapHue(roundTo(values.hue, oklchDecimalCount));

    return `oklch(${lightness} ${chroma} ${hue}${formatAlphaSuffix(color.alpha)})`;
}

/** Returns ` / alpha` when the alpha is below 1, otherwise an empty string. */
function formatAlphaSuffix(alpha: number): string {
    return alpha >= 1 ? "" : ` / ${roundTo(alpha, alphaDecimalCount)}`;
}

/** Rounds a number to a count of decimals, so it prints with no trailing zeros. */
function roundTo(value: number, decimals: number): number {
    return Number(value.toFixed(decimals));
}
