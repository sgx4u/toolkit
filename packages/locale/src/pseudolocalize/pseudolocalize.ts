import { readMessage } from "../utils/message-parser.util.js";

/** The accented form of `a` to `z`, then of `A` to `Z`. */
const accented = "åƀçðéƒĝĥîĵķļɱñöþǫŕšţüṽŵẋýžÅƁÇÐÉƑĜĤÎĴĶĻṀÑÖÞǪŔŠŢÜṼŴẊÝŽ";

/**
 * Turns a message into a pseudo-translation that shows untranslated text and
 * layouts that are too tight.
 *
 * Only literal text changes: ASCII letters get accents, `a`, `e`, `i`, `o` and
 * `u` are doubled to make the text longer, and the whole message is put in
 * `[ ]`. Arguments, branch keys, tags, `#` and quoting stay as they are, so
 * the result takes the same values and tags. Apply it to a catalog with
 * `mapValuesDeep` of `@sgx4u/object`.
 *
 * @throws `RangeError` when the message is not valid.
 *
 * @example
 * pseudolocalize("Hi {name}");
 * // "[Ĥîî {name}]"
 *
 * @example
 * pseudolocalize("<b>Go</b>");
 * // "[<b>Ĝöö</b>]"
 *
 * @see {@link parseMessage}
 */
export function pseudolocalize(message: string): string {
    const read = readMessage(message);
    if (!read.success) {
        throw new RangeError(
            `pseudolocalize: message must be a valid message, received one where at index ${read.index}: ${read.reason}`,
        );
    }

    let result = "";
    let end = 0;
    for (const [start, stop] of read.textRanges) {
        result +=
            message.slice(end, start) + accent(message.slice(start, stop));
        end = stop;
    }

    return `[${result}${message.slice(end)}]`;
}

/** Accents the ASCII letters of some text and doubles its vowels. */
function accent(text: string): string {
    return text.replace(/[A-Za-z]/g, (letter) => {
        const code = letter.charCodeAt(0);
        const mark = accented[code >= 97 ? code - 97 : code - 65 + 26]!;

        return /[aeiou]/i.test(letter) ? mark + mark : mark;
    });
}
