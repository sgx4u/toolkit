import { pluralForm, singularForm } from "../utils/inflection.util.js";
import { readLocale } from "../utils/locale.util.js";
import type { FormatCountArgumentsType } from "./format-count.type.js";

/**
 * Formats a count and the matching English noun.
 *
 * The number is formatted with `Intl.NumberFormat`, and the noun is singular
 * when the formatted number reads as `1` or `-1`, as in `pluralize`. Every
 * other finite count uses the plural. `-0`, and a count that rounds to it, is
 * shown as `0`. The noun is read as `pluralize` reads it, so in `cup of coffee`
 * it is `cup`. An empty noun adds nothing after the number. A non-finite count
 * gives `undefined`. A `locale` that is malformed, or that `Intl` has no number
 * format for, is formatted as English. Nothing throws and no input is mutated.
 *
 * @example
 * formatCount({ text: "apple", count: 1 }) // "1 apple"
 * formatCount({ text: "apple", count: 2 }) // "2 apples"
 * formatCount({ text: "cup of coffee", count: 2 }) // "2 cups of coffee"
 * formatCount({ text: "", count: 2 }) // "2"
 * formatCount({ text: "cat", count: Number.POSITIVE_INFINITY }) // undefined
 * @see {@link getOrdinal} Writes an English ordinal such as `1st`.
 */
export function formatCount({
    text,
    count,
    locale,
}: FormatCountArgumentsType): string | undefined {
    if (!Number.isFinite(count)) return undefined;

    const numberFormat = new Intl.NumberFormat([...readLocale(locale), "en"]);
    let formatted = numberFormat.format(count);
    // A count that rounds to zero is written without its sign.
    if (formatted === numberFormat.format(-0)) {
        formatted = numberFormat.format(0);
    }
    if (text === "") return formatted;

    const isOne =
        formatted === numberFormat.format(1) ||
        formatted === numberFormat.format(-1);

    return `${formatted} ${isOne ? singularForm(text) : pluralForm(text)}`;
}
