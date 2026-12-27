import {
    isAlphaComponent,
    isPercentage,
    readColorFunction,
    readDecimal,
} from "../utils/color-function.util.js";

/**
 * Reports whether the text is a CSS Color Level 4 `rgb()` or `rgba()` color.
 *
 * Channels may be comma-separated or space-separated. Alpha may be a
 * fourth comma-separated component or a slash component. A channel is a
 * number from 0 through 255 or a percentage from 0% through 100%, and all
 * three channels use the same kind. Alpha is a number from 0 through 1 or
 * a percentage. The keyword `none` is not accepted. Surrounding whitespace
 * is ignored. Nothing throws and no input is mutated.
 *
 * @example
 * isRgbColor("rgb(1, 2, 3)") // true
 * isRgbColor("rgb(1 2 3 / 0.5)") // true
 * isRgbColor("rgb(255 0 0 / 0.5)") // true
 * isRgbColor("red") // false
 * @see {@link isHslColor} Checks an `hsl()` or `hsla()` color.
 * @see {@link isHexColor} Checks a hexadecimal color.
 */
export function isRgbColor(text: string): boolean {
    const parts = readColorFunction(text, ["rgb", "rgba"]);
    if (parts === undefined) return false;

    const kinds = parts.channels.map((channel) => channelKind(channel));
    if (kinds.some((kind) => kind === undefined)) return false;
    if (kinds[0] !== kinds[1] || kinds[1] !== kinds[2]) return false;

    return parts.alpha === undefined || isAlphaComponent(parts.alpha);
}

/**
 * Classifies one RGB channel as `"number"`, `"percent"`, or `undefined`
 * when it is out of range.
 */
function channelKind(channel: string): "number" | "percent" | undefined {
    if (channel.endsWith("%")) {
        return isPercentage(channel) ? "percent" : undefined;
    }

    const amount = readDecimal(channel);
    if (amount === undefined || amount < 0 || amount > 255) return undefined;

    return "number";
}
