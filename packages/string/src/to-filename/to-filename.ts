import { readTextArguments } from "../utils/arguments.util.js";
import { toCount } from "../utils/count.util.js";
import { countUtf8Bytes, fitUtf8Graphemes } from "../utils/utf8.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { ToFilenameArgumentsType } from "./to-filename.type.js";

/**
 * Windows device names that cannot be a file stem, in capitals.
 *
 * `COM` and `LPT` are reserved only for the digits 1 through 9, and for
 * the superscript digits that Windows reads as 1, 2, and 3.
 */
const reservedStemExpression =
    /^(?:CON|PRN|AUX|NUL|CONIN\$|CONOUT\$|(?:COM|LPT)[1-9¹²³])$/u;

const reservedCharactersExpression = /[<>:"/\\|?*\p{Cc}]+/gu;

// Invisible characters no file name needs: direction marks, which can hide the
// ending, soft hyphens, zero-width spaces and fillers. Joiners, variation
// selectors and tags stay, because scripts and emoji use them.
const invisibleCharacterExpression =
    /[\p{Bidi_Control}\u00ad\u180e\u200b\u2028\u2029\u2060-\u2064\u206a-\u206f\u3164\ufeff\uffa0]/gu;

/**
 * Turns text into one safe file name.
 *
 * The call takes the text itself or one arguments object. The input should be a
 * base name, not a path. `\` and `/` are replaced; they are not treated as
 * directories. Reserved characters `<>:"/\\|?*` and control characters
 * (`U+0000`–`U+001F` and `U+007F`–`U+009F`) are replaced. A run of those
 * characters becomes one replacement. Invisible direction characters such as
 * `U+202E` are removed, so a name cannot show another ending than it has, and
 * so are zero-width spaces, soft hyphens and other invisible fillers. Joiners
 * inside emoji and words stay. Trailing ASCII spaces, periods and joiners are
 * removed, and also before the extension when the name is cut.
 * An empty result becomes `_`. `CON`, `PRN`, `AUX`, `NUL`, `COM1`–`COM9`, and
 * `LPT1`–`LPT9` (also with a superscript digit), `CONIN$`, and `CONOUT$` get
 * `_` appended to the stem, including names such as `CON.txt`. A name longer
 * than `maximumBytes` in UTF-8 is cut between graphemes, and keeps its last
 * extension when that fits. Nothing throws and no input is mutated.
 *
 * @example
 * toFilename("CON.txt") // "CON_.txt"
 * toFilename("a<b>c") // "a-b-c"
 * toFilename("photo\u202Egpj.exe") // "photogpj.exe"
 * toFilename("") // "_"
 * @see {@link slugify} Builds a slug from letters and digits.
 * @see {@link getUniqueName} Returns a free name when this one is taken.
 */
export function toFilename(input: string | ToFilenameArgumentsType): string {
    const {
        text,
        replacement = "-",
        maximumBytes = 255,
    } = readTextArguments<ToFilenameArgumentsType>(input);
    const safeReplacement = replacement
        .replace(invisibleCharacterExpression, "")
        .replace(reservedCharactersExpression, "");
    const cleaned = trimNameEnd(
        text
            .replace(invisibleCharacterExpression, "")
            .replace(reservedCharactersExpression, () => safeReplacement),
    );

    return limitFilenameBytes(
        suffixReservedDeviceName(cleaned || "_"),
        Math.max(1, toCount(maximumBytes)),
    );
}

/** `text` without trailing ASCII spaces, periods or zero-width joiners. */
function trimNameEnd(text: string): string {
    let end = text.length;
    while (end > 0 && ". \u200c\u200d".includes(text.charAt(end - 1))) end -= 1;

    return text.slice(0, end);
}

/** The name, with `_` inserted after a reserved stem. */
function suffixReservedDeviceName(text: string): string {
    const stem = text.split(".", 1)[0]!;
    if (!isReservedDeviceStem(stem)) return text;

    return `${stem}_${text.slice(stem.length)}`;
}

/**
 * Shortens `text` to at most `maximumBytes` UTF-8 bytes and repairs the
 * tail.
 */
function limitFilenameBytes(text: string, maximumBytes: number): string {
    if (countUtf8Bytes(text) <= maximumBytes) return text;

    const dotIndex = text.lastIndexOf(".");
    const extension = dotIndex > 0 ? text.slice(dotIndex) : "";
    const extensionBytes = countUtf8Bytes(extension);
    if (extension.length > 0 && extensionBytes < maximumBytes) {
        const stem = fitUtf8Graphemes(
            text.slice(0, dotIndex),
            maximumBytes - extensionBytes,
        );
        return `${repairStem(stem)}${extension}`;
    }

    return repairStem(fitUtf8Graphemes(text, maximumBytes));
}

/** Whether Windows reserves that device name. */
function isReservedDeviceStem(stem: string): boolean {
    return reservedStemExpression.test(trimNameEnd(stem).toUpperCase());
}

/**
 * Makes a cut stem safe: its end trimmed, `_` when nothing is left, and its
 * last grapheme replaced with `_` when it is a reserved device name.
 */
function repairStem(cut: string): string {
    const stem = trimNameEnd(cut);
    if (stem.length === 0) return "_";
    if (!isReservedDeviceStem(stem)) return stem;

    const head = splitIntoUnits(stem, "grapheme").slice(0, -1).join("");

    return `${head}_`;
}
