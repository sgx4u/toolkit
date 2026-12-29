import {
    isAlphaComponent,
    isPercentage,
    readColorFunction,
    readDecimal,
    stripHueUnit,
} from "../utils/color-function.util.js";

/**
 * Reports whether the text is a CSS Color Level 4 `hsl()` or `hsla()` color.
 *
 * Channels may be comma-separated or space-separated. Alpha may be a
 * fourth comma-separated component or a slash component. The hue is a
 * number with an optional `deg`, `rad`, `grad` or `turn` unit. Saturation
 * and lightness are percentages from 0% through 100%. Alpha is a number
 * from 0 through 1 or a percentage. The keyword `none` is not accepted.
 * Surrounding whitespace is ignored. Nothing throws and no input is mutated.
 *
 * @example
 * isHslColor("hsl(120, 50%, 40%)") // true
 * isHslColor("hsl(120 50% 40% / 50%)") // true
 * isHslColor("hsl(120 100% 50% / 0.5)") // true
 * isHslColor("red") // false
 * @see {@link isRgbColor} Checks an `rgb()` or `rgba()` color.
 * @see {@link isHexColor} Checks a hexadecimal color.
 */
export function isHslColor(text: string): boolean {
    const parts = readColorFunction(text, ["hsl", "hsla"]);
    if (parts === undefined) return false;

    const [hue, saturation, lightness] = parts.channels;

    return (
        isHue(hue) &&
        isPercentage(saturation) &&
        isPercentage(lightness) &&
        (parts.alpha === undefined || isAlphaComponent(parts.alpha))
    );
}

/** Whether `hue` is a number with an optional angle unit. */
function isHue(hue: string): boolean {
    return readDecimal(stripHueUnit(hue)) !== undefined;
}
