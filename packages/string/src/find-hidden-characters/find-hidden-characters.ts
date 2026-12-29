import type {
    HiddenCharacterKindType,
    HiddenCharacterType,
} from "../types/hidden-character.type.js";
import { readTextArguments } from "../utils/arguments.util.js";
import type { FindHiddenCharactersArgumentsType } from "./find-hidden-characters.type.js";

/**
 * The characters that may be hidden. The first group holds the flags of
 * England, Scotland and Wales, which are made of tag characters and are kept.
 */
const candidatePattern =
    /(\u{1F3F4}\u{E0067}\u{E0062}(?:\u{E0065}\u{E006E}\u{E0067}|\u{E0073}\u{E0063}\u{E0074}|\u{E0077}\u{E006C}\u{E0073})\u{E007F})|[\p{Default_Ignorable_Code_Point}\p{Cc}\u2800\uFFF9-\uFFFB]/gu;

/** The scripts that are written from right to left. */
const rightToLeftScripts =
    "Adlam Arabic Avestan Chorasmian Cypriot Elymaic Garay Hanifi_Rohingya Hatran Hebrew Imperial_Aramaic Inscriptional_Pahlavi Inscriptional_Parthian Kharoshthi Lydian Mandaic Manichaean Mende_Kikakui Meroitic_Cursive Meroitic_Hieroglyphs Nabataean Nko Old_Hungarian Old_North_Arabian Old_Sogdian Old_South_Arabian Old_Turkic Old_Uyghur Palmyrene Phoenician Psalter_Pahlavi Samaritan Sidetic Sogdian Syriac Thaana Yezidi";

/** The scripts that use joiners: for a virama, or to join or part letters. */
const joiningScripts =
    "Adlam Arabic Avestan Chorasmian Hanifi_Rohingya Inscriptional_Parthian Mandaic Manichaean Mongolian Nko Old_Uyghur Phags_Pa Psalter_Pahlavi Sogdian Syriac Warang_Citi Ahom Balinese Batak Bengali Bhaiksuki Brahmi Buginese Chakma Devanagari Dives_Akuru Dogra Grantha Gujarati Gunjala_Gondi Gurmukhi Gurung_Khema Hanunoo Javanese Kaithi Kannada Kawi Kharoshthi Khmer Khojki Khudawadi Kirat_Rai Malayalam Masaram_Gondi Meetei_Mayek Modi Myanmar Nandinagari Newa Oriya Rejang Saurashtra Sharada Siddham Sinhala Soyombo Sundanese Syloti_Nagri Tagalog Tai_Tham Takri Tamil Telugu Tibetan Tifinagh Tirhuta Tulu_Tigalari Zanabazar_Square";

type ScriptPatternsType = { rightToLeft: RegExp; joining: RegExp };

let scriptPatterns: ScriptPatternsType | undefined;

/** A letter of the Arabic script. */
const arabicLetterPattern = /(?=\p{L})\p{Script=Arabic}/u;

/** A letter of the Mongolian script. */
const mongolianLetterPattern = /(?=\p{L})\p{Script=Mongolian}/u;

const characterNames: Record<number, string> = {
    0x00: "NULL",
    0x08: "BACKSPACE",
    0x1b: "ESCAPE",
    0x7f: "DELETE",
    0x85: "NEXT LINE",
    0xad: "SOFT HYPHEN",
    0x34f: "COMBINING GRAPHEME JOINER",
    0x61c: "ARABIC LETTER MARK",
    0x115f: "HANGUL CHOSEONG FILLER",
    0x1160: "HANGUL JUNGSEONG FILLER",
    0x180e: "MONGOLIAN VOWEL SEPARATOR",
    0x200b: "ZERO WIDTH SPACE",
    0x200c: "ZERO WIDTH NON-JOINER",
    0x200d: "ZERO WIDTH JOINER",
    0x200e: "LEFT-TO-RIGHT MARK",
    0x200f: "RIGHT-TO-LEFT MARK",
    0x202a: "LEFT-TO-RIGHT EMBEDDING",
    0x202b: "RIGHT-TO-LEFT EMBEDDING",
    0x202c: "POP DIRECTIONAL FORMATTING",
    0x202d: "LEFT-TO-RIGHT OVERRIDE",
    0x202e: "RIGHT-TO-LEFT OVERRIDE",
    0x2060: "WORD JOINER",
    0x2061: "FUNCTION APPLICATION",
    0x2062: "INVISIBLE TIMES",
    0x2063: "INVISIBLE SEPARATOR",
    0x2064: "INVISIBLE PLUS",
    0x2066: "LEFT-TO-RIGHT ISOLATE",
    0x2067: "RIGHT-TO-LEFT ISOLATE",
    0x2068: "FIRST STRONG ISOLATE",
    0x2069: "POP DIRECTIONAL ISOLATE",
    0x2800: "BRAILLE PATTERN BLANK",
    0x3164: "HANGUL FILLER",
    0xfe0e: "VARIATION SELECTOR-15",
    0xfe0f: "VARIATION SELECTOR-16",
    0xfeff: "ZERO WIDTH NO-BREAK SPACE",
    0xffa0: "HALFWIDTH HANGUL FILLER",
};

/**
 * Lists the hidden characters of a text: the ones a reader cannot see.
 *
 * Each has a kind: `tag` for tag characters, `bidi` for the controls that
 * change the reading direction, `variation-selector`, `control` for control
 * characters other than tab, line feed and carriage return, `blank` for
 * characters that look like a space or a gap (Hangul fillers and the blank
 * braille pattern), and `invisible` for the rest, such as the zero width space,
 * the soft hyphen and a byte order mark.
 *
 * Ordinary uses are not listed: a zero width joiner inside an emoji sequence, a
 * variation selector up to U+FE0F after an emoji or a symbol, a variation
 * selector other than the Mongolian ones after a Chinese character, U+FE00 or
 * U+FE01 after a curly quote or a full-width punctuation mark, a joiner between
 * letters of a script that needs it (Arabic and the Indic scripts, for
 * example), a zero width joiner directly after an Arabic letter, as Persian
 * writes its year mark, a zero width non-joiner between a letter or digit and
 * an Arabic letter (of several in a row, the first), the Mongolian vowel
 * separator between Mongolian letters, the direction marks in a text that has
 * right-to-left letters, and the flags of England, Scotland and Wales. The
 * embeddings, overrides and isolates (U+202A to U+202E and U+2066 to U+2069) are
 * listed in every text, because they can make a line read in another order than
 * it is stored. A hidden character never makes the one next to it ordinary. The
 * list is in text order and is empty when nothing is hidden.
 *
 * @example
 * findHiddenCharacters("pay\u200Bpal");
 * // [{ kind: "invisible", index: 3, length: 1, codePoint: 8203, name: "ZERO WIDTH SPACE" }]
 * @example
 * findHiddenCharacters({ text: "a\u200B\u0000", kinds: ["control"] });
 * // [{ kind: "control", index: 2, length: 1, codePoint: 0, name: "NULL" }]
 * @see {@link stripHiddenCharacters}
 * @see {@link escapeHiddenCharacters}
 */
export function findHiddenCharacters(
    input: string | FindHiddenCharactersArgumentsType,
): HiddenCharacterType[] {
    const { text, kinds } =
        readTextArguments<FindHiddenCharactersArgumentsType>(input);
    const isRightToLeft = readScriptPatterns().rightToLeft.test(text);
    const found: HiddenCharacterType[] = [];
    // Where the last hidden character ends, whatever its kind.
    let hiddenEnd = -1;

    for (const match of text.matchAll(candidatePattern)) {
        const [character, flag] = match;
        if (flag !== undefined || "\t\n\r".includes(character)) continue;

        const isAfterHidden = hiddenEnd === match.index;
        if (
            isOrdinaryUse(
                text,
                match.index,
                character,
                isRightToLeft,
                isAfterHidden,
            )
        )
            continue;

        hiddenEnd = match.index + character.length;
        const kind = getKind(character);
        if (kinds !== undefined && !kinds.includes(kind)) continue;

        const codePoint = character.codePointAt(0)!;
        const name = characterNames[codePoint];
        found.push({
            kind,
            index: match.index,
            length: character.length,
            codePoint,
            ...(name === undefined ? {} : { name }),
        });
    }

    return found;
}

/** Builds the patterns of the two groups of scripts, once. */
function readScriptPatterns(): ScriptPatternsType {
    scriptPatterns ??= {
        rightToLeft: new RegExp(
            `(?=\\p{L})[${toClass("Script", rightToLeftScripts)}]`,
            "u",
        ),
        joining: new RegExp(
            `(?=[\\p{L}\\p{M}])[${toClass("scx", joiningScripts)}]`,
            "u",
        ),
    };

    return scriptPatterns;
}

/** Tells whether the character at `index` does its normal work there. */
function isOrdinaryUse(
    text: string,
    index: number,
    character: string,
    isRightToLeft: boolean,
    isAfterHidden: boolean,
): boolean {
    if (/[\u061C\u200E\u200F]/u.test(character)) return isRightToLeft;

    // Long enough for an emoji with a skin tone and a selector. The neighbours
    // are tested one by one, because V8 misreads some classes before `$`.
    const before = [...text.slice(Math.max(0, index - 5), index)];
    let end = index + character.length;
    // Of a doubled non-joiner, a typo, the first does the work.
    if (character === "\u200C" && before.at(-1) !== character) {
        while (text[end] === character) end += 1;
    }

    const [following = ""] = text.slice(end, end + 2);
    // A hidden neighbour does not count: removing it would expose this one.
    const previous = isAfterHidden ? "" : (before.at(-1) ?? "");
    const next = /[\p{Default_Ignorable_Code_Point}\u2800]/u.test(following)
        ? ""
        : following;

    if (/\p{Variation_Selector}/u.test(character))
        return isSelectorInPlace(character, previous, next);
    if (character === "\u180E")
        return (
            /\p{Script=Mongolian}/u.test(previous) &&
            mongolianLetterPattern.test(next)
        );
    if (character !== "\u200C" && character !== "\u200D") return false;

    const emoji = before.filter(
        (part) => !/[\p{Emoji_Modifier}\uFE0F]/u.test(part),
    );
    const joinsEmoji =
        character === "\u200D" &&
        /\p{Extended_Pictographic}/u.test(emoji.at(-1) ?? "") &&
        /\p{Extended_Pictographic}/u.test(next);

    // Persian and Urdu put one after a number or a Latin word too.
    const endsWord =
        character === "\u200C" &&
        /[\p{L}\p{Nd}]/u.test(previous) &&
        arabicLetterPattern.test(next);

    // Persian writes one after the letter of its solar year mark.
    const keepsShape =
        character === "\u200D" && arabicLetterPattern.test(previous);

    const { joining } = readScriptPatterns();

    // After a mark, such as a virama, a joiner may also end a word.
    return (
        joinsEmoji ||
        endsWord ||
        keepsShape ||
        (joining.test(previous) &&
            (/\p{M}/u.test(previous) || joining.test(next)))
    );
}

/** Sorts one hidden character into its kind. */
function getKind(character: string): HiddenCharacterKindType {
    if (/[\u{E0000}-\u{E007F}]/u.test(character)) return "tag";
    if (/\p{Variation_Selector}/u.test(character)) return "variation-selector";
    if (/\p{Bidi_Control}/u.test(character)) return "bidi";
    if (/\p{Cc}/u.test(character)) return "control";
    if (/[\u115F\u1160\u2800\u3164\uFFA0]/u.test(character)) return "blank";

    return "invisible";
}

/** Writes the inside of a character class for the scripts the runtime knows. */
function toClass(property: "Script" | "scx", names: string): string {
    return names
        .split(" ")
        .map((name) => `\\p{${property}=${name}}`)
        .filter(isKnownPattern)
        .join("");
}

/** Tells whether a variation selector follows a character it can change. */
function isSelectorInPlace(
    selector: string,
    previous: string,
    next: string,
): boolean {
    if (selector === "\uFE0E" || selector === "\uFE0F") {
        // A digit, # or * takes a selector only as part of a keycap.
        if (/[0-9#*]/u.test(previous)) return next === "\u20E3";

        return /[\p{Emoji}\p{S}\p{Ideographic}]/u.test(previous);
    }
    if (/[\u180B-\u180F]/u.test(selector))
        return mongolianLetterPattern.test(previous);
    // Chinese text picks the place of these marks with a selector.
    if (
        /[\uFE00\uFE01]/u.test(selector) &&
        /[\u2018\u2019\u201C\u201D\u3001\u3002\uFF01\uFF0C\uFF0E\uFF1A\uFF1B\uFF1F]/u.test(
            previous,
        )
    )
        return true;
    if (/[\uFE00-\uFE0D]/u.test(selector))
        return /[\p{S}\p{Ideographic}]/u.test(previous);

    return /\p{Ideographic}/u.test(previous);
}

/** Tells whether the runtime accepts a pattern, so knows its script. */
function isKnownPattern(source: string): boolean {
    try {
        new RegExp(source, "u");
        return true;
    } catch {
        return false;
    }
}
