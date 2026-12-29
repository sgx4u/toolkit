import { directionMarks } from "../constants/direction-marks.constant.js";
import { readCached } from "./locale-cache.util.js";

/** How a locale writes a number. Each sign and digit is one character. */
export type NumberRulesType = {
    digits: readonly string[];
    group: string;
    decimal: string;
    minus: string;
};

/**
 * A number with `,` between groups and `.` before the decimals. The last group
 * has three digits, and those before it have three, or two as in India.
 */
const groupedNumber =
    /^(?:[1-9]\d{0,2}(?:,\d{3})+|[1-9]\d?(?:,\d{2})+,\d{3}|\d+)?(?:\.\d+)?$/;

/** The digits read in every locale. */
const westernDigits = "0123456789";

/** The rules of each locale, and of each currency in it, read so far. */
const numberRules = new Map<string, NumberRulesType>();

/** The percent sign of each locale read so far. */
const percentSigns = new Map<string, string>();

/**
 * Number rules of `locale`, or `undefined` when the tag is malformed. With a
 * `currency` they are the rules for amounts of it, which some locales write
 * with other separators than plain numbers. They are read once and shared, so a
 * caller must not change them.
 */
export function readNumberRules(
    locale: string,
    currency?: string,
): NumberRulesType | undefined {
    try {
        return readCached(numberRules, `${locale} ${currency ?? ""}`, () => {
            // One decimal place, so the decimal sign shows for every currency.
            const parts = new Intl.NumberFormat(locale, {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1,
                ...(currency !== undefined && { style: "currency", currency }),
            }).formatToParts(-1234567.8);
            const digits = new Intl.NumberFormat(locale, {
                useGrouping: false,
            }).format(9876543210);

            return {
                digits: [...digits].reverse(),
                group: findPart(parts, "group") ?? ",",
                decimal: findPart(parts, "decimal") ?? ".",
                minus: (findPart(parts, "minusSign") ?? "-").replace(
                    directionMarks,
                    "",
                ),
            };
        });
    } catch {
        return undefined;
    }
}

/** The percent sign of `locale`, a valid tag. */
export function readPercentSign(locale: string): string {
    return readCached(percentSigns, locale, () => {
        const formatter = new Intl.NumberFormat(locale, { style: "percent" });

        return findPart(formatter.formatToParts(0.5), "percentSign") ?? "%";
    });
}

/**
 * Reads `text` with `rules`, or `undefined` when it is not a number. Its digits
 * are all those of the rules or all 0 to 9. Spaces around it are ignored.
 */
export function readLocalizedNumber(
    text: string,
    { digits, group, decimal, minus }: NumberRulesType,
): number | undefined {
    const characters = [...text.replace(directionMarks, "").trim()];
    const sign = characters[0] ?? "";
    const isNegative = sign === minus || sign === "-";
    if (isNegative || sign === "+") characters.shift();

    const groupSigns = listGroupSigns(group);
    const usedDigits = /[0-9]/.test(text) ? westernDigits : digits;
    let written = "";
    for (const character of characters) {
        const digit = usedDigits.indexOf(character);
        if (digit >= 0) written += digit;
        else if (groupSigns.includes(character)) written += ",";
        else if (character === decimal) written += ".";
        else return undefined;
    }

    if (written === "" || !groupedNumber.test(written)) return undefined;

    const value = Number(written.replaceAll(",", ""));
    if (!Number.isFinite(value)) return undefined;

    return isNegative ? -value : value;
}

/** The value of the first part of one kind. */
function findPart(
    parts: Intl.NumberFormatPart[],
    type: Intl.NumberFormatPartTypes,
): string | undefined {
    return parts.find((part) => part.type === type)?.value;
}

/** Every sign that is read as the group separator `group`. */
function listGroupSigns(group: string): string[] {
    // Swiss text uses the straight and the curly apostrophe alike.
    if (group === "'" || group === "’") return ["'", "’"];
    // People type, and programs write, any of these spaces for one another.
    if (group.trim() === "") return [group, " ", "\u00a0", "\u202f"];

    return [group];
}
