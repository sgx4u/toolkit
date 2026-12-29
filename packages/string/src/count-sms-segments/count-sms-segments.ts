import {
    gsmBasicCharacters,
    gsmExtensionCharacters,
} from "../data/gsm-alphabet.data.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { SmsSegmentsType } from "./count-sms-segments.type.js";

const basicSet: ReadonlySet<string> = new Set(gsmBasicCharacters);
const extensionSet: ReadonlySet<string> = new Set(gsmExtensionCharacters);

/**
 * Counts the SMS parts a text is sent as, the encoding it needs and the
 * room left in the last part.
 *
 * A text whose characters are all in the GSM 7-bit alphabet of 3GPP TS 23.038
 * is `"gsm7"`: one part holds 160 septets, and each of several parts 153. The
 * characters of the extension table (`^ { } \ [ ~ ] |`, `€` and the form
 * feed) take two septets. Any other text is `"ucs2"`: one part holds 70
 * UTF-16 code units, and each of several parts 67. A character of two units
 * is never split over two parts, so a part can end one unit short. The
 * national language shift tables are not used, so a character that only they
 * hold counts as unsupported. A gateway that replaces characters before
 * sending can count differently. Nothing throws and no input is mutated.
 *
 * @example
 * countSmsSegments("Hello") // { encoding: "gsm7", length: 5, segments: 1, remaining: 155, unsupported: [] }
 * countSmsSegments("It’s on") // { encoding: "ucs2", length: 7, segments: 1, remaining: 63, unsupported: ["’"] }
 * countSmsSegments("a".repeat(161)) // { encoding: "gsm7", length: 161, segments: 2, remaining: 145, unsupported: [] }
 * @see {@link normalizePunctuation} Turns curly quotes and dashes into ASCII ones.
 * @see {@link countBytes} Counts the UTF-8 bytes of a text.
 */
export function countSmsSegments(text: string): SmsSegmentsType {
    const unsupported = findUnsupported(text);
    const isGsm = unsupported.length === 0;
    const sizes = Array.from(text, (character) => {
        if (!isGsm) return character.length;

        return extensionSet.has(character) ? 2 : 1;
    });
    const length = sizes.reduce((total, size) => total + size, 0);
    const single = isGsm ? 160 : 70;
    const { segments, remaining } =
        length <= single
            ? { segments: length === 0 ? 0 : 1, remaining: single - length }
            : packParts(sizes, isGsm ? 153 : 67);

    return {
        encoding: isGsm ? "gsm7" : "ucs2",
        length,
        segments,
        remaining,
        unsupported,
    };
}

/** The distinct graphemes that hold a character outside the GSM alphabet. */
function findUnsupported(text: string): string[] {
    const unsupported = new Set<string>();
    for (const grapheme of splitIntoUnits(text)) {
        const isGsm = Array.from(grapheme).every(
            (character) =>
                basicSet.has(character) || extensionSet.has(character),
        );
        if (!isGsm) unsupported.add(grapheme);
    }

    return [...unsupported];
}

/** Fills parts of `capacity` units in order, never splitting a character. */
function packParts(
    sizes: readonly number[],
    capacity: number,
): { segments: number; remaining: number } {
    let segments = 1;
    let used = 0;
    for (const size of sizes) {
        if (used + size > capacity) {
            segments += 1;
            used = 0;
        }

        used += size;
    }

    return { segments, remaining: capacity - used };
}
