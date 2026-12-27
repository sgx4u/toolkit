import { renderMessage } from "../utils/message-renderer.util.js";
import type { FormatMessageArgumentsType } from "./format-message.type.js";

/**
 * Writes an ICU message as text, with the plurals, numbers and dates of a
 * locale.
 *
 * In a `plural`, an `=n` branch is matched against the value itself; if none
 * matches, the plural category of the value minus the offset picks the branch,
 * and then `other`. `#` is the value minus the offset, formatted for the
 * locale. A `select` compares the value as text, then takes `other`. A plain
 * `{x}` writes a string, number, bigint or boolean as `String` does, without
 * digit grouping, so that ids and years stay whole, and writes a `Date` as a
 * short date and time. `date` and `time` take a `Date` or epoch milliseconds.
 * Only the arguments and tags of the chosen branches are needed. Values and
 * tag handlers are read as own properties. A tag without children calls its
 * handler with `""`. Nothing is escaped for HTML; `escapeHtml` of
 * `@sgx4u/html` does that. For an amount whose currency varies, use
 * `formatMoney` of `@sgx4u/money`.
 *
 * A `::` number skeleton that names no precision keeps up to 6 fraction
 * digits, as ICU does, unless it is compact or a currency.
 *
 * A locale that `Intl` has no data for is formatted as `en`. The generic time
 * zone name `v` is written as the short one, such as `GMT+7`, in a language
 * that has no pattern for it beside the other fields, such as Thai.
 *
 * @throws `RangeError` for an invalid message, locale or time zone; a used
 * value that is missing, `null` or `undefined`; a value of a number or plural
 * that is not a number or bigint; an object that is not a `Date` in a plain
 * `{x}`, or any object in a `select`; an invalid date; or a tag without a
 * handler. An error of a tag handler passes through.
 *
 * @decision A plain `{n}` has no digit grouping, unlike in ICU, so that ids and years stay whole.
 *
 * @example
 * formatMessage({
 *     message: "{n, plural, =0 {No files} one {# file} other {# files}}",
 *     locale: "en",
 *     values: { n: 1234 },
 * });
 * // "1,234 files"
 *
 * @example
 * formatMessage({
 *     message: "{n, plural, offset:1 =1 {{name}} one {{name} and # other} other {{name} and # others}}",
 *     locale: "en",
 *     values: { n: 3, name: "Ada" },
 * });
 * // "Ada and 2 others"
 *
 * @see {@link formatMessageParts}
 * @see {@link createTranslator}
 */
export function formatMessage({
    message,
    locale,
    values,
    tags,
    timeZone,
}: FormatMessageArgumentsType): string {
    return renderMessage({
        functionName: "formatMessage",
        message,
        locale,
        values,
        tags,
        timeZone,
        isTextOnly: true,
    }).join("");
}
