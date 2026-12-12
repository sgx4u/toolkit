import { assertLocale, readNumericDateFormat } from "../utils/locale.util.js";
import type { GetLocaleDatePatternArgumentsType } from "./get-locale-date-pattern.type.js";

/**
 * Returns the locale's numeric date pattern, such as `dd/MM/yyyy`.
 *
 * The pattern is built from `formatToParts` of a fixed Gregorian reference
 * date. Day, month, and year parts become `dd`, `MM`, and `yyyy`. Other
 * parts are copied as separators.
 *
 * @throws {@link RangeError} When `locale` is not a BCP 47 tag.
 * @throws {@link TypeError} When `locale` is not a string.
 * @example
 * getLocaleDatePattern({ locale: "en-US" }); // "MM/dd/yyyy" or the runtime's numeric order
 */
export function getLocaleDatePattern({
    locale,
}: GetLocaleDatePatternArgumentsType = {}): string {
    assertLocale({ locale: locale, functionName: "getLocaleDatePattern" });
    let pattern = "";
    for (const part of readNumericDateFormat(locale).parts) {
        if (part.type === "day") {
            pattern += "dd";
        } else if (part.type === "month") {
            pattern += "MM";
        } else if (part.type === "year") {
            pattern += "yyyy";
        } else if (part.type === "literal") {
            pattern += part.value;
        }
    }

    return pattern;
}
