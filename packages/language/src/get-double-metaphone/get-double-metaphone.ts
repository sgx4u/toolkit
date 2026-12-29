import { removeDiacritics } from "@sgx4u/string";
import type { DoubleMetaphoneCodeType } from "./get-double-metaphone.type.js";

const maximumCodeLength = 4;

/**
 * Returns the two Double Metaphone codes of an English word or name.
 *
 * This is the algorithm Lawrence Philips published in 2000. The codes hold
 * consonant sounds: `X` is "sh", `0` is "th", and `A` is any vowel at the
 * start. The secondary code is another pronunciation, often the one of the
 * language a name comes from: `Smith` is `SM0` and `XMT`, `Schmidt` is `XMT`
 * and `SMT`, so the two share `XMT`. `secondary` equals `primary` when there
 * is one pronunciation. Codes are capped at four characters.
 *
 * Accents are removed first, except that `Ç` is read as `S`. Text with
 * nothing to encode returns `undefined`. Nothing throws and the input is
 * not mutated.
 *
 * @example
 * getDoubleMetaphone("Smith") // { primary: "SM0", secondary: "XMT" }
 * getDoubleMetaphone("Schmidt") // { primary: "XMT", secondary: "SMT" }
 * getDoubleMetaphone("Robert") // { primary: "RPRT", secondary: "RPRT" }
 * getDoubleMetaphone("") // undefined
 * @see {@link getSoundex} Encodes an English name as a four-character code.
 * @see {@link getMetaphone} Encodes an English word by its consonant sounds.
 * @see {@link soundsAlike} Reports whether two words share a phonetic code.
 */
export function getDoubleMetaphone(
    text: string,
): DoubleMetaphoneCodeType | undefined {
    const word = readWord(text);
    let primary = "";
    let secondary = "";
    let index = 0;
    if (startsWithAny(word, 0, ["GN", "KN", "PN", "PS", "WR"])) {
        // The first letter is silent.
        index = 1;
    } else if (word.text.startsWith("X")) {
        // `Xavier` starts with the sound of `S`.
        primary = "S";
        secondary = "S";
        index = 1;
    }

    while (
        index < word.text.length &&
        (primary.length < maximumCodeLength ||
            secondary.length < maximumCodeLength)
    ) {
        const step = encodeLetter(word, index);
        primary += step.primary;
        secondary += step.secondary;
        index += step.advance;
    }

    if (primary.length === 0 && secondary.length === 0) return undefined;

    return {
        primary: primary.slice(0, maximumCodeLength),
        secondary: secondary.slice(0, maximumCodeLength),
    };
}

/** The uppercase text and what its spelling says about its origin. */
type WordType = {
    /**
     * Starts and ends with a letter. Empty when `text` has no Latin letter.
     */
    text: string;
    /** Whether the spelling looks Slavic or German, such as `Filipowicz`. */
    isSlavoGermanic: boolean;
    /**
     * Whether the name starts like a Dutch or German one, such as `Van Dam`.
     */
    isGermanic: boolean;
};

/** What one step adds to the codes. */
type StepType = {
    /** Added to the primary code. May be empty. */
    primary: string;
    /** Added to the secondary code. May be empty. */
    secondary: string;
    /** How many characters this step reads. */
    advance: number;
};

/**
 * Prepares the text the rules read.
 *
 * Spaces inside the text stay, because some rules look for a separate word
 * such as `VAN `.
 */
function readWord(source: string): WordType {
    const letters = source
        .split(/[Çç]|[Cc]̧/u)
        .map(removeDiacritics)
        .join("Ç")
        .toUpperCase();
    const start = letters.search(/[A-ZÇ]/u);
    let end = letters.length;
    while (end > 0 && !/[A-ZÇ]/u.test(letters.charAt(end - 1))) end -= 1;
    const text = letters.slice(Math.max(start, 0), end);

    return {
        text,
        isSlavoGermanic: /[WK]|CZ/u.test(text),
        isGermanic: /^(?:V[AO]N |SCH)/u.test(text),
    };
}

/**
 * Encodes the letter at `index`, with the letters after it that belong to it.
 */
function encodeLetter(word: WordType, index: number): StepType {
    const letter = word.text.charAt(index);
    switch (letter) {
        case "A":
        case "E":
        case "I":
        case "O":
        case "U":
        case "Y":
            // Only a vowel at the start is heard.
            return step(1, index === 0 ? "A" : "");
        case "B":
            return encodePlain(word, index, "P", "B");
        case "C":
            return encodeC(word, index);
        case "D":
            return encodeD(word, index);
        case "F":
        case "V":
            return encodePlain(word, index, "F", letter);
        case "G":
            return encodeG(word, index);
        case "H":
            return encodeH(word, index);
        case "J":
            return encodeJ(word, index);
        case "K":
        case "Q":
            return encodePlain(word, index, "K", letter);
        case "L":
            return encodeL(word, index);
        case "M":
            return encodeM(word, index);
        case "N":
            return encodePlain(word, index, "N", "N");
        case "P":
            return startsWithAny(word, index, ["PH"])
                ? step(2, "F")
                : encodePlain(word, index, "P", "PB");
        case "R":
            return encodeR(word, index);
        case "S":
            return encodeS(word, index);
        case "T":
            return encodeT(word, index);
        case "W":
            return encodeW(word, index);
        case "X":
            return encodeX(word, index);
        case "Z":
            return encodeZ(word, index);
        case "Ç":
            return step(1, "S");
        default:
            return step(1, "");
    }
}

/** Encodes a letter that has one sound. */
function encodePlain(
    word: WordType,
    index: number,
    symbol: string,
    absorbed: string,
): StepType {
    return step(isOneOf(word, index + 1, absorbed) ? 2 : 1, symbol);
}

/** Encodes `C`, which is a `K` in words of Greek and German origin. */
function encodeC(word: WordType, index: number): StepType {
    // German `Bacher`, but not `Achilles`.
    if (
        index > 1 &&
        !isVowel(word, index - 2) &&
        startsWithAny(word, index - 1, ["ACH"]) &&
        !isOneOf(word, index + 2, "I") &&
        (!isOneOf(word, index + 2, "E") ||
            startsWithAny(word, index - 2, ["BACHER", "MACHER"]))
    ) {
        return step(2, "K");
    }
    if (index === 0 && startsWithAny(word, 0, ["CAESAR"])) return step(2, "S");
    if (startsWithAny(word, index, ["CH"])) return encodeCh(word, index);

    // Polish `Czerny`, but not the end of `Filipowicz`.
    if (
        startsWithAny(word, index, ["CZ"]) &&
        !startsWithAny(word, index - 2, ["WICZ"])
    ) {
        return step(2, "S", "X");
    }
    // Italian `Focaccia`.
    if (startsWithAny(word, index, ["CCIA"])) return step(3, "X");

    const startsWithMc = index === 1 && word.text.startsWith("M");
    if (startsWithAny(word, index, ["CC"]) && !startsWithMc) {
        return encodeCc(word, index);
    }
    if (startsWithAny(word, index, ["CK", "CG", "CQ"])) return step(2, "K");
    if (startsWithAny(word, index, ["CIA", "CIE", "CIO"])) {
        return step(2, "S", "X");
    }
    if (startsWithAny(word, index, ["CI", "CE", "CY"])) return step(2, "S");

    // `Mac Caffrey` and `Mac Gregor` have one sound across the space.
    if (startsWithAny(word, index, ["C C", "C G", "C Q"])) return step(3, "K");

    // Only `McC` still has a double `C` here.
    const isDoubled =
        startsWithAny(word, index, ["CC"]) &&
        !startsWithAny(word, index, ["CCE", "CCI"]);

    return step(isDoubled ? 2 : 1, "K");
}

/** Whether the letter at `index` is a vowel. `Y` is one here. */
function isVowel(word: WordType, index: number): boolean {
    return isOneOf(word, index, "AEIOUY");
}

/** Encodes `CH`, which is a `K` in words of Greek and German origin. */
function encodeCh(word: WordType, index: number): StepType {
    // Italian `Chianti`.
    if (startsWithAny(word, index, ["CHIA"])) return step(2, "K");
    if (index > 0 && startsWithAny(word, index, ["CHAE"])) {
        return step(2, "K", "X");
    }

    const isGreekStart =
        index === 0 && /^CH(?:ARAC|ARIS|EM|OR(?!E)|YM)/u.test(word.text);
    const isHard =
        isGreekStart ||
        word.isGermanic ||
        startsWithAny(word, index - 2, ["ORCHES", "ARCHIT", "ORCHID"]) ||
        isOneOf(word, index + 2, "TS") ||
        // `Wachtler` and `Bach`, but not `Tichner`.
        ((index === 0 || isOneOf(word, index - 1, "AEOU")) &&
            (index + 2 === word.text.length ||
                isOneOf(word, index + 2, " BFHLMNRVW")));
    if (isHard) return step(2, "K");
    if (index === 0) return step(2, "X");
    if (word.text.startsWith("MC")) return step(2, "K");

    return step(2, "X", "K");
}

/** Encodes a double `C` that is not the one in `McC`. */
function encodeCc(word: WordType, index: number): StepType {
    const isSoft =
        isOneOf(word, index + 2, "IEH") &&
        !startsWithAny(word, index + 2, ["HU"]);
    if (!isSoft) return step(2, "K");

    // `Accident` and `Success`, but not Italian `Bertucci`.
    const hasTwoSounds =
        (index === 1 && word.text.startsWith("A")) ||
        startsWithAny(word, index - 1, ["UCCEE", "UCCES"]);

    return step(3, hasTwoSounds ? "KS" : "X");
}

/** Encodes `D`, including `DG` before `E`, `I` or `Y`. */
function encodeD(word: WordType, index: number): StepType {
    if (startsWithAny(word, index, ["DGE", "DGI", "DGY"])) return step(3, "J");
    if (startsWithAny(word, index, ["DG"])) return step(2, "TK");

    return encodePlain(word, index, "T", "DT");
}

/** Encodes `G`, including `GH`, `GN` and Italian `GLI`. */
function encodeG(word: WordType, index: number): StepType {
    if (startsWithAny(word, index, ["GH"])) return encodeGh(word, index);
    if (startsWithAny(word, index, ["GN"])) return encodeGn(word, index);

    // Italian `Tagliaro`.
    if (startsWithAny(word, index, ["GLI"]) && !word.isSlavoGermanic) {
        return step(2, "KL", "L");
    }
    if (index === 0 && /^G(?:Y|E[BILPRSY]|I[BELN])/u.test(word.text)) {
        return step(2, "K", "J");
    }
    if (
        startsWithAny(word, index, ["GER", "GY"]) &&
        !/^[DMR]ANGER/u.test(word.text) &&
        !isOneOf(word, index - 1, "EI") &&
        !startsWithAny(word, index - 1, ["RGY", "OGY"])
    ) {
        return step(2, "K", "J");
    }
    if (
        isOneOf(word, index + 1, "EIY") ||
        startsWithAny(word, index - 1, ["AGGI", "OGGI"])
    ) {
        if (word.isGermanic || startsWithAny(word, index, ["GET"])) {
            return step(2, "K");
        }

        // A French `-gier` at the end of a word is always soft.
        const isFrenchEnding = /^GIER(?: |$)/u.test(
            word.text.slice(index, index + 5),
        );

        return step(2, "J", isFrenchEnding ? "J" : "K");
    }

    return encodePlain(word, index, "K", "G");
}

/** Encodes `GH`, which is a `K`, an `F`, or silent. */
function encodeGh(word: WordType, index: number): StepType {
    if (index === 0) {
        return step(2, startsWithAny(word, 0, ["GHI"]) ? "J" : "K");
    }
    if (!isVowel(word, index - 1)) return step(2, "K");

    // `Hugh`, `bough` and `Broughton`.
    if (
        isOneOf(word, index - 2, "BDH") ||
        isOneOf(word, index - 3, "BDH") ||
        isOneOf(word, index - 4, "BH")
    ) {
        return step(2, "");
    }
    // `laugh`, `cough` and `rough`.
    if (isOneOf(word, index - 1, "U") && isOneOf(word, index - 3, "CGLRT")) {
        return step(2, "F");
    }

    return step(2, isOneOf(word, index - 1, "I") ? "" : "K");
}

/** Encodes `GN`, which is `KN` in Slavic and Germanic words. */
function encodeGn(word: WordType, index: number): StepType {
    if (word.isSlavoGermanic) return step(2, "KN");
    if (index === 1 && isVowel(word, 0)) return step(2, "KN", "N");
    // `Cagney`.
    if (startsWithAny(word, index, ["GNEY"])) return step(2, "KN");

    return step(2, "N", "KN");
}

/**
 * Encodes `H`, which is heard only before a vowel, at the start or after
 * a vowel.
 */
function encodeH(word: WordType, index: number): StepType {
    const isHeard =
        isVowel(word, index + 1) && (index === 0 || isVowel(word, index - 1));

    return isHeard ? step(2, "H") : step(1, "");
}

/** Encodes `J`, which is `H` in Spanish names such as `Jose`. */
function encodeJ(word: WordType, index: number): StepType {
    // Spanish `San Jacinto` and `Jose`.
    if (word.text.startsWith("SAN ")) return step(1, "H");
    if (startsWithAny(word, index, ["JOSE"])) {
        const isFirstName = index === 0 && /^JOSE(?: |$)/u.test(word.text);

        return step(1, isFirstName ? "H" : "J", "H");
    }

    const advance = isOneOf(word, index + 1, "J") ? 2 : 1;
    // `Jankelowicz` can be written `Yankelovich`.
    if (index === 0) return step(advance, "J", "A");
    if (
        isVowel(word, index - 1) &&
        !word.isSlavoGermanic &&
        isOneOf(word, index + 1, "AO")
    ) {
        return step(advance, "J", "H");
    }
    if (index === word.text.length - 1) return step(advance, "J", "");

    const isSilent =
        isOneOf(word, index + 1, "LTKSNMBZ") || isOneOf(word, index - 1, "SKL");

    return step(advance, isSilent ? "" : "J");
}

/** Encodes `L`, including a silent Spanish `LL`. */
function encodeL(word: WordType, index: number): StepType {
    // Spanish `cabrillo` and `gallegos`, where the `LL` can be silent.
    const isSpanish =
        (index === word.text.length - 3 &&
            startsWithAny(word, index - 1, ["ILLO", "ILLA", "ALLE"])) ||
        (startsWithAny(word, index - 1, ["ALLE"]) &&
            /(?:AS|OS|A|O)$/u.test(word.text.slice(-2)));
    if (isSpanish) return step(2, "L", "");

    return encodePlain(word, index, "L", "L");
}

/** Encodes `M`, skipping a silent `B` in `thumb` and `dumber`. */
function encodeM(word: WordType, index: number): StepType {
    // The `B` of `thumb` and `dumber` is silent.
    const hasSilentB =
        startsWithAny(word, index - 1, ["UMB"]) &&
        (index + 2 === word.text.length ||
            startsWithAny(word, index + 2, ["ER"]));

    return step(hasSilentB || isOneOf(word, index + 1, "M") ? 2 : 1, "M");
}

/** Encodes `R`, including a silent French ending. */
function encodeR(word: WordType, index: number): StepType {
    // French `Rogier`, but not German `Hochmeier`.
    const isFrenchEnding =
        index === word.text.length - 1 &&
        !word.isSlavoGermanic &&
        startsWithAny(word, index - 2, ["IE"]) &&
        !startsWithAny(word, index - 4, ["ME", "MA"]);
    if (isFrenchEnding) return step(1, "", "R");

    return encodePlain(word, index, "R", "R");
}

/** Encodes `S`, including `SH`, `SIO` and `SIA`. */
function encodeS(word: WordType, index: number): StepType {
    // `island` and `Carlysle`.
    if (startsWithAny(word, index - 1, ["ISL", "YSL"])) return step(1, "");
    if (index === 0 && startsWithAny(word, 0, ["SUGAR"])) {
        return step(1, "X", "S");
    }
    if (startsWithAny(word, index, ["SH"])) {
        const isGermanEnding = startsWithAny(word, index + 1, [
            "HEIM",
            "HOEK",
            "HOLM",
            "HOLZ",
        ]);

        return step(2, isGermanEnding ? "S" : "X");
    }
    if (startsWithAny(word, index, ["SIO", "SIA"])) {
        return step(3, "S", word.isSlavoGermanic ? "S" : "X");
    }
    if (startsWithAny(word, index, ["SZ"])) return step(2, "S", "X");
    // `Smith` can match `Schmidt`, and `Snider` can match `Schneider`.
    if (index === 0 && isOneOf(word, 1, "MNLW")) return step(1, "S", "X");
    if (startsWithAny(word, index, ["SC"])) return encodeSc(word, index);

    // French `Artois`.
    const isFrenchEnding =
        index === word.text.length - 1 &&
        startsWithAny(word, index - 2, ["AI", "OI"]);
    if (isFrenchEnding) return step(1, "", "S");

    return encodePlain(word, index, "S", "S");
}

/** Encodes `SC` and `SCH`. */
function encodeSc(word: WordType, index: number): StepType {
    if (!startsWithAny(word, index, ["SCH"])) {
        return step(3, isOneOf(word, index + 2, "IEY") ? "S" : "SK");
    }

    // Dutch `Schermerhorn` and `Schenker`, then `school` and `Schuyler`.
    if (startsWithAny(word, index + 3, ["ER", "EN"])) {
        return step(3, "X", "SK");
    }
    if (startsWithAny(word, index + 3, ["OO", "UY", "ED", "EM"])) {
        return step(3, "SK");
    }

    const isBeforeConsonant =
        index === 0 && !isVowel(word, 3) && !isOneOf(word, 3, "W");

    return step(3, "X", isBeforeConsonant ? "S" : "X");
}

/** Encodes `T`, including `TION`, `TCH` and `TH`. */
function encodeT(word: WordType, index: number): StepType {
    if (startsWithAny(word, index, ["TION", "TIA", "TCH"])) {
        return step(3, "X");
    }
    if (startsWithAny(word, index, ["TH", "TTH"])) {
        // `Thomas` and `Thames`.
        const isHard =
            word.isGermanic || startsWithAny(word, index + 2, ["OM", "AM"]);

        return step(2, isHard ? "T" : "0", "T");
    }

    return encodePlain(word, index, "T", "TD");
}

/** Encodes `W`, including `WR` and Polish `WICZ`. */
function encodeW(word: WordType, index: number): StepType {
    if (startsWithAny(word, index, ["WR"])) return step(2, "R");

    // `Wasserman` can match `Vasserman`.
    let primary = "";
    let secondary = "";
    if (index === 0 && isVowel(word, 1)) {
        primary = "A";
        secondary = "F";
    } else if (index === 0 && startsWithAny(word, 0, ["WH"])) {
        primary = "A";
        secondary = "A";
    }

    // `Arnow` can match `Arnoff`.
    const canBeF =
        (index === word.text.length - 1 && isVowel(word, index - 1)) ||
        startsWithAny(word, index - 1, ["EWSKI", "EWSKY", "OWSKI", "OWSKY"]) ||
        word.text.startsWith("SCH");
    if (canBeF) return step(1, primary, `${secondary}F`);

    // Polish `Filipowicz`.
    if (startsWithAny(word, index, ["WICZ", "WITZ"])) {
        return step(4, `${primary}TS`, `${secondary}FX`);
    }

    return step(1, primary, secondary);
}

/** Encodes `X`, which is silent in a French ending such as `Breaux`. */
function encodeX(word: WordType, index: number): StepType {
    // French `Breaux`.
    const isSilent =
        index === word.text.length - 1 &&
        startsWithAny(word, index - 2, ["AU", "OU"]);

    return encodePlain(word, index, isSilent ? "" : "KS", "CX");
}

/** Encodes `Z`, including Chinese `ZH`. */
function encodeZ(word: WordType, index: number): StepType {
    // Chinese `Zhao`.
    if (startsWithAny(word, index, ["ZH"])) return step(2, "J");

    const canBeTs =
        startsWithAny(word, index, ["ZZO", "ZZI", "ZZA"]) ||
        (word.isSlavoGermanic && index > 0 && !isOneOf(word, index - 1, "T"));

    return step(
        isOneOf(word, index + 1, "Z") ? 2 : 1,
        "S",
        canBeTs ? "TS" : "S",
    );
}

/**
 * Whether one of `options` starts at `index`. An index before the start
 * has none.
 */
function startsWithAny(
    word: WordType,
    index: number,
    options: readonly string[],
): boolean {
    return (
        index >= 0 &&
        options.some((option) => word.text.startsWith(option, index))
    );
}

/** Builds one encoding step with how far to advance and the symbols to add. */
function step(
    advance: number,
    primary: string,
    secondary: string = primary,
): StepType {
    return { primary, secondary, advance };
}

/** Whether the character at `index` exists and is in `characters`. */
function isOneOf(word: WordType, index: number, characters: string): boolean {
    const character = word.text.charAt(index);

    return character !== "" && characters.includes(character);
}
