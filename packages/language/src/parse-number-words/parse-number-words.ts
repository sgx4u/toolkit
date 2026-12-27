import {
    indianScales,
    internationalScales,
    ones,
    tens,
} from "../data/number-words.data.js";
import { toOrdinalWord } from "../utils/number-words.util.js";

/** The one scale whose count can hold the same scale. */
const crore = 10_000_000;
const lakh = 100_000;
const thousand = 1000;

type TokenType = { kind: "unit" | "hundred" | "scale"; value: number };

/** Every cardinal and ordinal word with what it counts. */
const vocabulary: ReadonlyMap<string, TokenType> =
    /* @__PURE__ */ createVocabulary();

/**
 * Reads a number written in English words.
 *
 * It takes cardinals and ordinals, `and`, hyphens, `lakh` and `crore`, a
 * leading `minus`, `negative` or `-` and decimals after `point`, in any letter
 * case. A comma can follow a scale word such as `thousand`, and scale words can
 * follow the decimals. A full stop at the end is ignored. A leading `a` or `an`
 * counts as one before `hundred`, a scale or `dozen`, and a last word `dozen`
 * multiplies the whole number before it by twelve. Digits can stand before scale
 * words, such as `3 million` or `2.5 lakh`. Their commas must group thousands,
 * or lakhs and crores, so a decimal comma such as `2,50 million` is not read. A
 * count of crores can hold crores, as `spellNumber` writes large Indian numbers.
 * Any other text, words that do not form one number such as `"one two"`, and a
 * whole number past the safe integer range give `undefined`. Nothing throws.
 *
 * @example
 * parseNumberWords("one hundred and twenty-three") // 123
 * parseNumberWords("Twenty First") // 21
 * parseNumberWords("two lakh fifty thousand") // 250000
 * parseNumberWords("one thousand, two hundred") // 1200
 * parseNumberWords("one point five million") // 1500000
 * parseNumberWords("minus one point five") // -1.5
 * parseNumberWords("a hundred and five") // 105
 * parseNumberWords("2.5 lakh") // 250000
 * parseNumberWords("-2 million") // -2000000
 * parseNumberWords("two dozen") // 24
 * parseNumberWords("one two") // undefined
 * @see {@link spellNumber} Writes a number in words.
 */
export function parseNumberWords(text: string): number | undefined {
    const trimmed = dropFullStops(text.trim()).toLowerCase();
    // A hyphen joins words, but one at the start is a minus sign.
    const hasMinusSign = trimmed.startsWith("-");
    const body = hasMinusSign ? trimmed.slice(1).trimStart() : trimmed;
    if (body.startsWith("-")) return undefined;
    let words = body
        .split(/[\s-]+/)
        .filter((word) => word !== "")
        .map(dropScaleComma);
    const hasMinusWord = words[0] === "minus" || words[0] === "negative";
    if (hasMinusSign && hasMinusWord) return undefined;
    const sign = hasMinusSign || hasMinusWord ? -1 : 1;
    if (hasMinusWord) words.shift();
    if (!words.every(isAndInPlace)) return undefined;
    words = words.filter((word) => word !== "and");

    const fromDigits = readDigitsWithScales(words);
    if (fromDigits !== undefined) return sign * fromDigits || 0;
    if (isArticleForOne(words)) words.shift();
    if (words.at(-1) === "dozen") {
        const before = words.slice(0, -1);
        // A dozen counts a cardinal, so `first dozen` is not a number.
        if (before.some(isOrdinal)) return undefined;
        const count = before.length === 0 ? 1 : readWhole(before);
        const total = (count ?? Number.NaN) * 12;

        return Number.isSafeInteger(total) ? sign * total || 0 : undefined;
    }

    const point = words.indexOf("point");
    // An ordinal has no decimals.
    if (point !== -1 && words.some(isOrdinal)) return undefined;
    const whole =
        point === 0
            ? 0
            : readWhole(words.slice(0, point === -1 ? words.length : point));
    if (whole === undefined) return undefined;
    if (point === -1) return sign * whole || 0;

    const decimals = readDecimals(whole, words.slice(point + 1));

    return decimals === undefined ? undefined : sign * decimals || 0;
}

/** `text` without the full stops at its end. */
function dropFullStops(text: string): string {
    let end = text.length;
    while (end > 0 && text[end - 1] === ".") end -= 1;

    return text.slice(0, end);
}

/** `word` without the comma that can follow a scale word. */
function dropScaleComma(word: string): string {
    if (!word.endsWith(",")) return word;

    const bare = word.slice(0, -1);
    const kind = vocabulary.get(bare)?.kind;

    return kind === "hundred" || kind === "scale" ? bare : word;
}

/**
 * Reads the words after `point`: digit words, then any scale words, as in
 * `one point five million`.
 */
function readDecimals(
    whole: number,
    words: readonly string[],
): number | undefined {
    const end = words.findIndex((word) => {
        const kind = vocabulary.get(word)?.kind;

        return kind === "hundred" || kind === "scale";
    });
    const scales = end === -1 ? [] : words.slice(end);
    const digits = words
        .slice(0, words.length - scales.length)
        .map((word) => ones.indexOf(word));
    if (digits.length === 0 || digits.some((digit) => digit < 0 || digit > 9)) {
        return undefined;
    }

    const written = `${whole}.${digits.join("")}`;
    const [first] = scales;
    if (first === undefined) return Number(written);
    // `one thousand point five million` is not a number.
    if (whole >= Math.min(1000, vocabulary.get(first)!.value)) return undefined;

    return readDigitsWithScales([written, ...scales]);
}

/**
 * Reads digits followed by scale words, each larger than the one before,
 * such as `2.5 lakh` or `3 thousand crore`.
 */
function readDigitsWithScales(words: readonly string[]): number | undefined {
    const [digits = "", ...scales] = words;
    // Commas group thousands, as 1,200,000, or lakhs, as 12,00,000.
    const match =
        /^(\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})(?:\.(\d+))?$/.exec(
            digits,
        );
    if (match === null || scales.length === 0) return undefined;

    const [, whole = "", fraction = ""] = match;
    let multiplier = 1n;
    let previous = 0;
    for (const word of scales) {
        const token = vocabulary.get(word);
        if (
            token === undefined ||
            token.kind === "unit" ||
            isOrdinal(word) ||
            token.value <= previous
        ) {
            return undefined;
        }
        multiplier *= BigInt(token.value);
        previous = token.value;
    }
    const scaled = BigInt(`${whole.replaceAll(",", "")}${fraction}`);
    const total = Number(`${scaled * multiplier}e-${fraction.length}`);

    return total <= Number.MAX_SAFE_INTEGER ? total : undefined;
}

/**
 * Whether `word` is not an `and`, or an `and` between a `hundred` or scale
 * word and a smaller number, as in `one thousand and five`.
 */
function isAndInPlace(
    word: string,
    index: number,
    words: readonly string[],
): boolean {
    if (word !== "and") return true;

    const before = words[index - 1] ?? "";
    const kind = vocabulary.get(before)?.kind;

    return (
        (kind === "hundred" || kind === "scale") &&
        !isOrdinal(before) &&
        vocabulary.get(words[index + 1] ?? "")?.kind === "unit"
    );
}

/** Whether the first word is an `a` or `an` that counts one. */
function isArticleForOne(words: readonly string[]): boolean {
    const [first, second = ""] = words;
    if (first !== "a" && first !== "an") return false;
    if (second === "dozen") return true;

    const kind = vocabulary.get(second)?.kind;

    return (kind === "hundred" || kind === "scale") && !isOrdinal(second);
}

/** Builds the map from each number word to what it counts. */
function createVocabulary(): Map<string, TokenType> {
    const map = new Map<string, TokenType>();
    /** Adds a cardinal word and its ordinal. */
    const add = (word: string, token: TokenType): void => {
        map.set(word, token);
        map.set(toOrdinalWord(word), token);
    };
    ones.forEach((word, value) => add(word, { kind: "unit", value }));
    tens.forEach((word, index) => {
        if (word !== "") add(word, { kind: "unit", value: index * 10 });
    });
    add("hundred", { kind: "hundred", value: 100 });
    for (const [word, size] of [...internationalScales, ...indianScales]) {
        add(word, { kind: "scale", value: Number(size) });
    }

    return map;
}

/** Reads the words of a whole number; only the last one may be an ordinal. */
function readWhole(words: readonly string[]): number | undefined {
    if (words.length === 0) return undefined;

    // Finished scale groups, largest first, such as 2 lakh then 5 thousand.
    const groups: Array<{ scale: number; value: number }> = [];
    let current = 0;
    // The next unit must be below this: 100 at first, 10 after "twenty".
    let unitLimit = 100;
    for (const [index, word] of words.entries()) {
        const token = vocabulary.get(word);
        if (token === undefined) return undefined;
        if (index < words.length - 1 && isOrdinal(word)) return undefined;

        if (token.kind === "unit") {
            const isExtraZero = token.value === 0 && words.length > 1;
            if (token.value >= unitLimit || isExtraZero) return undefined;
            current += token.value;
            unitLimit = token.value < 20 ? 0 : 10;
        } else if (token.kind === "hundred") {
            // A bare `hundred` counts one only as the first number word.
            const isBare = current === 0 && groups.length > 0;
            if (current >= 100 || isBare) return undefined;
            current = (current || 1) * 100;
            unitLimit = 100;
        } else {
            let count = current;
            while (
                groups.length > 0 &&
                isPartOfCount({
                    group: groups.at(-1)!.scale,
                    scale: token.value,
                    // No units stand between the group and this scale word.
                    isAdjacent: count === 0,
                })
            ) {
                count += groups.pop()!.value;
            }
            const previous = groups.at(-1)?.scale;
            // Groups stand largest first, and two scale words do not meet.
            const isOutOfOrder =
                previous !== undefined &&
                (previous <= token.value || count === 0);
            if (isOutOfOrder) return undefined;
            groups.push({
                scale: token.value,
                value: (count || 1) * token.value,
            });
            current = 0;
            unitLimit = 100;
        }
    }

    const total = groups.reduce((sum, group) => sum + group.value, current);
    return Number.isSafeInteger(total) ? total : undefined;
}

/**
 * Whether an earlier group of `group` belongs to the count of a following
 * `scale`: the scale word right before it, as in `one million billion`, the
 * thousands of `one thousand two hundred million`, or the lakhs and crores of
 * a count of crores.
 */
function isPartOfCount({
    group,
    scale,
    isAdjacent,
}: {
    group: number;
    scale: number;
    isAdjacent: boolean;
}): boolean {
    // Only a count of crores holds its own scale, as in "one crore crore".
    if (group >= scale) return group === crore && scale === crore;

    return (
        isAdjacent || group === thousand || (scale === crore && group === lakh)
    );
}

/** Whether `word` is an ordinal, such as `first` or `hundredth`. */
function isOrdinal(word: string): boolean {
    // Every other ordinal ends in "th", and no cardinal does.
    return /(?:th|first|second|third)$/.test(word);
}
