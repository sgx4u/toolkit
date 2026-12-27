import { readTextArguments } from "../utils/arguments.util.js";
import type { IsHexColorArgumentsType } from "./is-hex-color.type.js";

/**
 * Reports whether the text is a hexadecimal color.
 *
 * The call takes the text itself or one arguments object. One leading `#`
 * is optional. The rest must be 3, 4, 6 or 8 hex digits. The default forms
 * are `#RGB`, `#RGBA`, `#RRGGBB` and `#RRGGBBAA`. Digits are
 * case-insensitive. Surrounding whitespace is not trimmed. Nothing throws
 * and no input is mutated.
 *
 * @example
 * isHexColor("#fff") // true
 * isHexColor("ffffff") // true
 * isHexColor("#ffff") // true
 * isHexColor("ggg") // false
 * isHexColor({ text: "#abc", allowShort: false }) // false
 * @see {@link isRgbColor} Checks an `rgb()` or `rgba()` color.
 * @see {@link isHslColor} Checks an `hsl()` or `hsla()` color.
 * @see {@link isHexadecimal} Checks hexadecimal digits with no `#`.
 */
export function isHexColor(input: string | IsHexColorArgumentsType): boolean {
    const {
        text,
        allowShort = true,
        allowAlpha = true,
    } = readTextArguments<IsHexColorArgumentsType>(input);
    const digits = /^#?([\dA-F]{3,8})$/i.exec(text)?.[1];

    switch (digits?.length) {
        case 3:
            return allowShort;
        case 4:
            return allowShort && allowAlpha;
        case 6:
            return true;
        case 8:
            return allowAlpha;
        default:
            return false;
    }
}
