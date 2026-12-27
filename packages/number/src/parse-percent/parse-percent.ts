import type { ParsePercentArgumentsType } from "./parse-percent.type.js";
import { directionMarks } from "../constants/direction-marks.constant.js";
import { multiplyDecimals } from "../utils/decimal.util.js";
import {
    readLocalizedNumber,
    readNumberRules,
    readPercentSign,
} from "../utils/locale-number.util.js";

/**
 * Reads a percentage as a ratio.
 *
 * `25%` gives `0.25`. The percent sign may come before or after the number, as
 * the locale writes it, and may be left out. Text that is not such a number
 * gives `undefined`, and so does a locale that is not a valid language tag,
 * such as `de_DE`.
 *
 * @example
 * parsePercent("25%") // 0.25
 * parsePercent({ text: "12,5 %", locale: "de" }) // 0.125
 * @see {@link applyPercentage} Takes a percentage of a number.
 */
export function parsePercent(
    input: string | ParsePercentArgumentsType,
): number | undefined {
    const { text, locale = "en" } =
        typeof input === "string" ? { text: input } : input;
    const rules = readNumberRules(locale);
    if (rules === undefined) return undefined;

    const number = readLocalizedNumber(
        removePercentSign(text, readPercentSign(locale)),
        rules,
    );

    return number === undefined ? undefined : multiplyDecimals(number, 1, 2);
}

/** `text` without the one percent sign at its start or end. */
function removePercentSign(text: string, sign: string): string {
    const clean = text.replace(directionMarks, "").trim();
    for (const mark of [sign.replace(directionMarks, ""), "%"]) {
        const index = clean.indexOf(mark);
        if (index < 0) continue;

        // A sign may stand before the percent sign, as in `-%25`.
        const atStart = index === 0 || /^[+\-−]$/.test(clean.slice(0, index));
        if (!atStart && index + mark.length !== clean.length) return clean;

        const rest = clean.slice(0, index) + clean.slice(index + mark.length);

        // Basque writes `−% 12`, which leaves a space after the sign.
        return rest.trim().replace(/^([+\-−])\s+/, "$1");
    }

    return clean;
}
