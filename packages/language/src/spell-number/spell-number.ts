import {
    indianScales,
    internationalScales,
    ones,
    tens,
} from "../data/number-words.data.js";
import { toOrdinalWord } from "../utils/number-words.util.js";
import type { SpellNumberArgumentsType } from "./spell-number.type.js";

/** One more than the largest value that is written. */
const exclusiveMaximum = /* @__PURE__ */ (() => 10n ** 36n)();

type StyleType = {
    scales: ReadonlyArray<readonly [string, bigint]>;
    britishAnd: boolean;
};

/**
 * Writes a number in English words.
 *
 * The call takes the number itself or one arguments object. `123` is
 * `"one hundred twenty-three"`, `-5` is `"minus five"`, and the digits after
 * the point are read one by one. A whole number must be a safe integer unless
 * it is a bigint. A number with more than two decimals, a fraction with
 * `ordinal`, `NaN`, an unsafe number and a value of 10^36 or more give
 * `undefined`. Nothing throws and no input is mutated.
 *
 * @example
 * spellNumber(123) // "one hundred twenty-three"
 * spellNumber(-5) // "minus five"
 * spellNumber(1.5) // "one point five"
 * spellNumber({ count: 123, britishAnd: true })
 * // "one hundred and twenty-three"
 * spellNumber({ count: 21, ordinal: true }) // "twenty-first"
 * spellNumber({ count: 2500000, system: "indian" }) // "twenty-five lakh"
 * spellNumber(1.234) // undefined
 * @see {@link parseNumberWords} Reads number words back.
 * @see {@link spellCurrency} Writes an amount of money.
 * @see {@link getOrdinal} Writes an English ordinal such as `1st`.
 */
export function spellNumber(
    input: number | bigint | SpellNumberArgumentsType,
): string | undefined {
    const options = typeof input === "object" ? input : { count: input };
    const { count, britishAnd = false, ordinal = false } = options;
    const parts = readParts(count);
    if (parts === undefined) return undefined;
    if (ordinal && parts.fraction !== "") return undefined;

    const scales =
        options.system === "indian" ? indianScales : internationalScales;
    let words = spellWhole(parts.whole, { scales, britishAnd });
    if (ordinal) words = toOrdinalPhrase(words);
    if (parts.fraction !== "") {
        const digits = [...parts.fraction].map((digit) => ones[Number(digit)]);
        words = `${words} point ${digits.join(" ")}`;
    }

    return parts.negative ? `minus ${words}` : words;
}

/** Splits `count` into its sign, whole part and decimals, if it can be written. */
function readParts(
    count: number | bigint,
): { negative: boolean; whole: bigint; fraction: string } | undefined {
    const negative = count < 0;
    if (typeof count === "bigint") {
        const whole = negative ? -count : count;
        return whole < exclusiveMaximum
            ? { negative, whole, fraction: "" }
            : undefined;
    }

    const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(Math.abs(count)));
    if (match === null || !Number.isSafeInteger(Math.trunc(count))) {
        return undefined;
    }

    return { negative, whole: BigInt(match[1]!), fraction: match[2] ?? "" };
}

/** Words for a whole number that is not negative. */
function spellWhole(value: bigint, style: StyleType): string {
    const parts: string[] = [];
    let rest = value;
    for (const [name, size] of style.scales) {
        if (rest < size) continue;
        // In the Indian system the count of crores can itself hold scales.
        parts.push(`${spellWhole(rest / size, style)} ${name}`);
        rest %= size;
    }

    if (rest > 0n || parts.length === 0) {
        const words = spellBelowThousand(Number(rest), style.britishAnd);
        const needsAnd = style.britishAnd && parts.length > 0 && rest < 100n;
        parts.push(needsAnd ? `and ${words}` : words);
    }

    return parts.join(" ");
}

/** Words for `value` from 0 to 999. */
function spellBelowThousand(value: number, britishAnd: boolean): string {
    const hundred = Math.floor(value / 100);
    const rest = value % 100;
    if (hundred === 0) return spellBelowHundred(rest);

    const head = `${ones[hundred]} hundred`;
    if (rest === 0) return head;

    return `${head} ${britishAnd ? "and " : ""}${spellBelowHundred(rest)}`;
}

/** Words for `value` from 0 to 99. */
function spellBelowHundred(value: number): string {
    if (value < 20) return ones[value]!;
    const ten = tens[Math.floor(value / 10)]!;
    const one = value % 10;

    return one === 0 ? ten : `${ten}-${ones[one]}`;
}

/** Makes the last word of a cardinal an ordinal. */
function toOrdinalPhrase(words: string): string {
    const start = Math.max(words.lastIndexOf(" "), words.lastIndexOf("-")) + 1;

    return `${words.slice(0, start)}${toOrdinalWord(words.slice(start))}`;
}
