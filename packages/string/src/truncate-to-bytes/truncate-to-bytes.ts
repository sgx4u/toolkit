import { toCount } from "../utils/count.util.js";
import { countUtf8Bytes, fitUtf8Graphemes } from "../utils/utf8.util.js";
import type { TruncateToBytesArgumentsType } from "./truncate-to-bytes.type.js";

/**
 * Shortens `text` so its UTF-8 encoding is at most `maximumBytes`.
 *
 * The call takes one arguments object. A grapheme is never split: the
 * first grapheme that does not fit in the remaining bytes is dropped with
 * everything after it, so a few bytes can stay unused. The omission is
 * measured in UTF-8 bytes as well. The default omission is the ellipsis.
 * `NaN` and a negative budget are `0`, and a fraction is cut to a whole
 * number. Nothing throws and no input is mutated.
 *
 * @example
 * truncateToBytes({ text: "éééé", maximumBytes: 5 }) // "é…"
 * truncateToBytes({ text: "hi", maximumBytes: 10 }) // "hi"
 * @see {@link truncate} Shortens text to a unit length.
 * @see {@link countBytes} Counts the UTF-8 bytes of text.
 * @see {@link truncateToDisplayWidth} Shortens text to a column budget.
 */
export function truncateToBytes({
    text,
    maximumBytes,
    omission = "\u2026",
}: TruncateToBytesArgumentsType): string {
    const limit = toCount(maximumBytes);
    if (countUtf8Bytes(text) <= limit) return text;

    const omissionBytes = countUtf8Bytes(omission);
    if (omissionBytes > limit) {
        return fitUtf8Graphemes(omission, limit);
    }

    return fitUtf8Graphemes(text, limit - omissionBytes) + omission;
}
