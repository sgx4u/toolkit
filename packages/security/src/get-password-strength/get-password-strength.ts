import { readTextArguments } from "../utils/text-arguments.util.js";
import { toAsciiLowerCase } from "../utils/ascii-case.util.js";
import { readCommonPasswordRanks } from "../utils/common-password.util.js";
import type {
    GetPasswordStrengthArgumentsType,
    GetPasswordStrengthResultType,
    PasswordStrengthReasonType,
} from "./get-password-strength.type.js";

/** A part of the password from `start` up to `end`, and the guesses it takes. */
type MatchType = {
    start: number;
    end: number;
    guesses: number;
    /** Empty for a part that has to be guessed character by character. */
    reasons: readonly PasswordStrengthReasonType[];
};

/** The cheapest way to cover a start of the password with a number of parts. */
type CoverType = {
    match: MatchType;
    /** The guesses of all parts multiplied. */
    product: number;
    total: number;
};

/** The place of each known word, counted from 1. */
type RanksType = ReadonlyMap<string, number>;

type KeyboardType = {
    rows: readonly string[];
    /** The keys with Shift held, at the same places. */
    shiftedRows: readonly string[];
    /** Whether each row sits half a key to the right of the one above it. */
    slanted: boolean;
    /** The characters a walk can start with. */
    characterCount: number;
    /** The mean number of keys beside a key. */
    neighbourCount: number;
};

/** The search takes time that grows fast with the length. */
const maximumLength = 100;

/** Characters read of each text in `userInputs`. */
const maximumUserInputLength = 1000;

/** The year the distance to a date is measured from. Fixed, so that a password keeps its score. */
const referenceYear = 2026;

/**
 * The letters each sign can stand for: the `L33T_TABLE` of zxcvbn
 * (https://github.com/dropbox/zxcvbn), listed by sign.
 *
 * MIT License
 *
 * Copyright (c) 2012-2016 Dan Wheeler and Dropbox, Inc.
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
const swappedLetters: Readonly<Record<string, string>> = {
    "4": "a",
    "@": "a",
    "8": "b",
    "(": "c",
    "{": "c",
    "[": "c",
    "<": "c",
    "3": "e",
    "6": "g",
    "9": "g",
    "1": "il",
    "!": "i",
    "|": "il",
    "0": "o",
    $: "s",
    "5": "s",
    "7": "tl",
    "+": "t",
    "%": "x",
    "2": "z",
};

/** Chinese, Japanese, Korean, and the scripts written without spaces. */
const shortWordScripts =
    /[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}\p{scx=Hangul}\p{scx=Thai}\p{scx=Lao}\p{scx=Khmer}\p{scx=Myanmar}]/u;

// The keys stand in columns, so two keys are neighbours when their columns
// are. The space keeps the first column of the lower rows free.
const keyboards: readonly KeyboardType[] = [
    {
        rows: [
            "`1234567890-=",
            " qwertyuiop[]\\",
            " asdfghjkl;'",
            " zxcvbnm,./",
        ],
        shiftedRows: [
            "~!@#$%^&*()_+",
            " QWERTYUIOP{}|",
            ' ASDFGHJKL:"',
            " ZXCVBNM<>?",
        ],
        slanted: true,
        characterCount: 94,
        neighbourCount: 4.6,
    },
    {
        rows: [" /*-", "789+", "456", "123", " 0."],
        shiftedRows: [],
        slanted: false,
        characterCount: 15,
        neighbourCount: 5.07,
    },
];

/**
 * Estimates how many guesses a password takes.
 *
 * The call takes the text itself or one arguments object. The estimate follows
 * the zxcvbn method: the password is covered by the parts that are cheapest to
 * guess, which are common passwords, signs for letters, words written
 * backwards, keyboard walks, repeats, sequences, dates and years, and single
 * characters for the rest. The word list is the one `isCommonPassword` uses, so
 * other dictionary words are not recognised unless they are in `userInputs`.
 * Only the first 100 characters are read, counted as `text.length` counts them,
 * so most emoji count as 2 or more. Empty text scores `0`. A high score does
 * not promise that a password is safe: it can be in a leak. Nothing throws and
 * no input is mutated.
 *
 * @returns A score from 0 to 4, the logarithm of the number of guesses, and what made the password easier to guess.
 * @example
 * getPasswordStrength("password") // { score: 0, guessesLog10: 0, reasons: ["commonPassword"] }
 * getPasswordStrength("correct horse battery staple").score // 4
 * getPasswordStrength({ text: "alice1987", userInputs: ["alice@example.com"] }).reasons // ["userInput", "year"]
 * @see {@link isCommonPassword} Checks the same common-password list.
 * @see {@link isStrongPassword} Checks a character-rule policy, not guessability.
 * @see {@link listPasswordIssues} Lists the rules a password policy finds missing.
 */
export function getPasswordStrength(
    input: string | GetPasswordStrengthArgumentsType,
): GetPasswordStrengthResultType {
    const { text, userInputs = [] } =
        readTextArguments<GetPasswordStrengthArgumentsType>(input);
    if (text.length === 0) {
        return { score: 0, guessesLog10: 0, reasons: ["empty"] };
    }

    const { guesses, reasons } = estimateGuesses(
        text.slice(0, maximumLength),
        rankUserInputs(userInputs),
        new Map(),
    );

    return {
        score: scoreFromGuesses(guesses),
        guessesLog10: Math.log10(guesses),
        reasons:
            text.length > maximumLength ? [...reasons, "truncated"] : reasons,
    };
}

/**
 * Ranks the texts of the caller and the words in them, in lowercase. Each is
 * kept in both ways Unicode can write accents.
 */
function rankUserInputs(userInputs: readonly string[]): RanksType {
    const ranks = new Map<string, number>();
    let rank = 0;
    for (const userInput of userInputs) {
        const text = userInput
            .slice(0, maximumUserInputLength)
            .normalize("NFC")
            .toLowerCase();
        for (const word of [text, ...text.split(/[^\p{L}\p{M}\p{N}]+/u)]) {
            if (!isLongEnough(word) || ranks.has(word)) continue;
            rank += 1;
            ranks.set(word, rank);
            ranks.set(word.normalize("NFD"), rank);
        }
    }

    return ranks;
}

/**
 * Whether a word of the caller is long enough to look for: 3 characters, or
 * 2 in a script where a whole name is often 2 characters.
 */
function isLongEnough(word: string): boolean {
    return Array.from(word).length >= (shortWordScripts.test(word) ? 2 : 3);
}

/**
 * The guesses for a text and the reasons for them. `known` keeps the result
 * of each repeated part, which is estimated on its own.
 */
function estimateGuesses(
    password: string,
    userRanks: RanksType,
    known: Map<string, GuessesType>,
): GuessesType {
    const saved = known.get(password);
    if (saved !== undefined) return saved;

    const cover = findCheapestCover(password, [
        ...findWords(password, userRanks),
        ...keyboards.flatMap((keyboard) =>
            findKeyboardWalks(password, keyboard),
        ),
        ...findRepeats(password, (part) =>
            estimateGuesses(part, userRanks, known),
        ),
        ...findSequences(password),
        ...findDates(password),
    ]);
    const result = {
        guesses: cover.guesses,
        reasons: [...new Set(cover.matches.flatMap(({ reasons }) => reasons))],
    };
    known.set(password, result);

    return result;
}

type GuessesType = { guesses: number; reasons: PasswordStrengthReasonType[] };

/** The zxcvbn score of a number of guesses. The 5 keeps a count just over a limit below it. */
function scoreFromGuesses(guesses: number): 0 | 1 | 2 | 3 | 4 {
    if (guesses < 1e3 + 5) return 0;
    if (guesses < 1e6 + 5) return 1;
    if (guesses < 1e8 + 5) return 2;
    if (guesses < 1e10 + 5) return 3;

    return 4;
}

/**
 * Finds the parts that cover the password with the fewest guesses.
 *
 * An attacker does not know the number of parts or their order, so a cover
 * of `n` parts costs `n!` times the product of their guesses, plus
 * `10000 ** (n - 1)` for trying shorter covers first. The best cover is
 * kept for every end and every number of parts.
 */
function findCheapestCover(
    password: string,
    matches: readonly MatchType[],
): { guesses: number; matches: MatchType[] } {
    const matchesByEnd = new Map<number, MatchType[]>();
    for (const match of matches) {
        const sameEnd = matchesByEnd.get(match.end);
        if (sameEnd === undefined) matchesByEnd.set(match.end, [match]);
        else sameEnd.push(match);
    }

    const covers: Map<number, CoverType>[] = [new Map()];
    for (let end = 1; end <= password.length; end += 1) {
        const best = new Map<number, CoverType>();
        covers.push(best);
        for (const match of matchesByEnd.get(end) ?? []) {
            const partLength = match.end - match.start;
            // A guess of a part costs at least a try of its first characters.
            const lowest = partLength === password.length ? 1 : 50;
            addMatch(best, covers, {
                ...match,
                guesses: Math.max(match.guesses, lowest),
            });
        }

        for (let start = 0; start < end; start += 1) {
            const length = end - start;
            addMatch(best, covers, {
                start,
                end,
                guesses: length === 1 ? 11 : 10 ** length,
                reasons: [],
            });
        }
    }

    const last = covers[password.length] as Map<number, CoverType>;
    let count = 1;
    let guesses = Number.POSITIVE_INFINITY;
    for (const [partCount, { total }] of last) {
        if (total < guesses) {
            guesses = total;
            count = partCount;
        }
    }

    const parts: MatchType[] = [];
    for (let end = password.length; end > 0; count -= 1) {
        const { match } = (covers[end] as Map<number, CoverType>).get(
            count,
        ) as CoverType;
        parts.push(match);
        end = match.start;
    }

    return { guesses, matches: parts.reverse() };
}

/** Puts `match` after every cover that ends where it starts, and keeps the cheaper cover of each number of parts. */
function addMatch(
    best: Map<number, CoverType>,
    covers: readonly Map<number, CoverType>[],
    match: MatchType,
): void {
    if (match.start === 0) {
        keepCheaper(best, 1, {
            match,
            product: match.guesses,
            total: match.guesses,
        });
        return;
    }

    for (const [count, cover] of covers[match.start] as Map<
        number,
        CoverType
    >) {
        // Two free parts in a row are one free part.
        if (match.reasons.length + cover.match.reasons.length === 0) continue;

        const partCount = count + 1;
        const product = cover.product * match.guesses;
        keepCheaper(best, partCount, {
            match,
            product,
            total: factorial(partCount) * product + 10_000 ** count,
        });
    }
}

/** Keeps `cover` when it costs less than the covers with as many parts or fewer. */
function keepCheaper(
    best: Map<number, CoverType>,
    count: number,
    cover: CoverType,
): void {
    for (const [otherCount, other] of best) {
        if (otherCount <= count && other.total <= cover.total) return;
    }

    best.set(count, cover);
}

/** `count` factorial. */
function factorial(count: number): number {
    let result = 1;
    for (let factor = 2; factor <= count; factor += 1) result *= factor;

    return result;
}

/** A part of the password in lowercase, as each list of words is looked up. */
type WordType = {
    /** With every letter in lowercase, as the words of the caller are. */
    user: string;
    /** With only `A` through `Z` in lowercase, as the common passwords are. */
    common: string;
};

/** Finds common passwords and words of the caller, also backwards and with signs for letters. */
function findWords(password: string, userRanks: RanksType): MatchType[] {
    const matches: MatchType[] = [];
    const lower = toAsciiLowerCase(password);
    const longest = findLongestWord(userRanks);
    const swaps = Object.entries(swappedLetters).filter(([sign]) =>
        password.includes(sign),
    );
    const addWord = (
        start: number,
        end: number,
        word: WordType,
        countFactor: () => number,
        change: PasswordStrengthReasonType[],
    ): void => {
        const userRank = userRanks.get(word.user);
        const commonRank = readCommonPasswordRanks().get(word.common);
        const rank = Math.min(userRank ?? Infinity, commonRank ?? Infinity);
        if (rank === Infinity) return;

        const capitals = countCapitalChoices(password.slice(start, end));
        matches.push({
            start,
            end,
            guesses: rank * countFactor() * capitals,
            reasons: [
                rank === userRank ? "userInput" : "commonPassword",
                ...change,
            ],
        });
    };

    for (let start = 0; start < password.length; start += 1) {
        const last = Math.min(password.length, start + longest);
        // No word has a single character.
        for (let end = start + 2; end <= last; end += 1) {
            const part = {
                user: password.slice(start, end).toLowerCase(),
                common: lower.slice(start, end),
            };
            addWord(start, end, part, () => 1, []);
            const backwards = {
                user: reverseText(part.user),
                common: reverseText(part.common),
            };
            addWord(start, end, backwards, () => 2, ["reversed"]);
            if (swaps.length === 0) continue;

            const userWords = listSwappedWords(part.user, swaps);
            for (const [index, common] of listSwappedWords(
                part.common,
                swaps,
            ).entries()) {
                if (common === part.common) continue;
                const word = { user: userWords[index] as string, common };
                addWord(
                    start,
                    end,
                    word,
                    () => countSwapChoices(part.common, common),
                    ["letterSwap"],
                );
            }
        }
    }

    return matches;
}

/** The length of the longest word that can be found. */
function findLongestWord(userRanks: RanksType): number {
    let longest = 0;
    for (const words of [readCommonPasswordRanks(), userRanks]) {
        for (const word of words.keys()) {
            longest = Math.max(longest, word.length);
        }
    }

    return longest;
}

/** The ways to choose the capitals of a word: 2 for the usual ones, which are the first letter, the last letter or all. */
function countCapitalChoices(word: string): number {
    const capitals = word.replace(/\P{Lu}/gu, "").length;
    if (capitals === 0) return 1;
    if (/^(?:\p{Lu}\P{Lu}+|\P{Lu}+\p{Lu}|\P{Ll}+)$/u.test(word)) return 2;

    return countChoices(capitals, word.replace(/\P{Ll}/gu, "").length);
}

/** The characters of a text from the last to the first. */
function reverseText(text: string): string {
    return Array.from(text).reverse().join("");
}

/** Every word the signs of a part can stand for. One sign stands for the same letter everywhere. */
function listSwappedWords(
    part: string,
    swaps: readonly [sign: string, letters: string][],
): string[] {
    let words = [part];
    for (const [sign, letters] of swaps) {
        if (!part.includes(sign)) continue;
        words = words.flatMap((word) =>
            Array.from(letters, (letter) => word.replaceAll(sign, letter)),
        );
    }

    return words;
}

/** The ways to choose which letters of `word` are written as signs in `part`. */
function countSwapChoices(part: string, word: string): number {
    const swaps = new Map<string, string>();
    for (let index = 0; index < part.length; index += 1) {
        const sign = part.charAt(index);
        if (sign !== word.charAt(index)) swaps.set(sign, word.charAt(index));
    }

    let choices = 1;
    for (const [sign, letter] of swaps) {
        const signs = part.split(sign).length - 1;
        const letters = part.split(letter).length - 1;
        choices *= letters === 0 ? 2 : countChoices(signs, letters);
    }

    return choices;
}

/** The ways to change at least 1 and at most `Math.min(first, second)` of all the characters. */
function countChoices(first: number, second: number): number {
    let choices = 0;
    for (let size = 1; size <= Math.min(first, second); size += 1) {
        choices += binomial(first + second, size);
    }

    return choices;
}

/** The ways to choose `size` of `count` things. */
function binomial(count: number, size: number): number {
    let result = 1;
    for (let index = 1; index <= size; index += 1) {
        result = (result * (count - size + index)) / index;
    }

    return result;
}

/** Finds walks over three neighbouring keys or more. */
function findKeyboardWalks(
    password: string,
    keyboard: KeyboardType,
): MatchType[] {
    const keys = Array.from({ length: password.length }, (_, index) =>
        findKey(keyboard, password.charAt(index)),
    );
    const matches: MatchType[] = [];
    let start = 0;
    while (start < password.length - 2) {
        let turns = 0;
        let lastDirection: string | undefined;
        let end = start + 1;
        for (; end < password.length; end += 1) {
            const direction = readDirection(keyboard, keys[end - 1], keys[end]);
            if (direction === undefined) break;
            if (direction !== lastDirection) turns += 1;
            lastDirection = direction;
        }

        if (end - start > 2) {
            const walked = keys.slice(start, end);
            matches.push({
                start,
                end,
                guesses: countWalkGuesses({
                    keyboard,
                    length: end - start,
                    turns,
                    shifted: walked.filter((key) => key?.shifted).length,
                }),
                reasons: ["keyboardWalk"],
            });
        }

        start = end;
    }

    return matches;
}

type KeyType = { row: number; column: number; shifted: boolean };

/** Where the key of a character is. */
function findKey(
    { rows, shiftedRows }: KeyboardType,
    character: string,
): KeyType | undefined {
    if (character === " ") return undefined;
    for (const shifted of [false, true]) {
        for (const [row, keys] of (shifted ? shiftedRows : rows).entries()) {
            const column = keys.indexOf(character);
            if (column !== -1) return { row, column, shifted };
        }
    }

    return undefined;
}

/** The step from one key to a neighbour, or `undefined` when they are not beside each other. */
function readDirection(
    { slanted }: KeyboardType,
    from: KeyType | undefined,
    to: KeyType | undefined,
): string | undefined {
    if (from === undefined || to === undefined) return undefined;
    const down = to.row - from.row;
    const right = to.column - from.column;
    if (Math.abs(down) > 1 || Math.abs(right) > 1) return undefined;
    if (down === 0 && right === 0) return undefined;
    // On slanted rows the key above and to the left is not a neighbour.
    if (slanted && down !== 0 && down === right) return undefined;

    return `${down} ${right}`;
}

/** The guesses for every walk up to this length with up to this many turns. */
function countWalkGuesses({
    keyboard: { characterCount, neighbourCount },
    length,
    turns,
    shifted,
}: {
    keyboard: KeyboardType;
    length: number;
    turns: number;
    shifted: number;
}): number {
    let guesses = 0;
    for (let size = 2; size <= length; size += 1) {
        for (let turn = 1; turn <= Math.min(turns, size - 1); turn += 1) {
            guesses +=
                binomial(size - 1, turn - 1) *
                characterCount *
                neighbourCount ** turn;
        }
    }

    if (shifted === 0) return guesses;

    const plain = length - shifted;

    return guesses * (plain === 0 ? 2 : countChoices(shifted, plain));
}

/** Finds a part that is written twice or more in a row, such as `aaa` and `abcabc`. */
function findRepeats(
    password: string,
    estimate: (part: string) => GuessesType,
): MatchType[] {
    const matches: MatchType[] = [];
    for (let start = 0; start < password.length; start += 1) {
        let coveredEnd = start;
        const longest = Math.floor((password.length - start) / 2);
        for (let size = 1; size <= longest; size += 1) {
            const part = password.slice(start, start + size);
            let end = start + size;
            while (password.startsWith(part, end)) end += size;
            // A larger part is worth a look only when it reaches further.
            if (end === start + size || end <= coveredEnd) continue;

            coveredEnd = end;
            const { guesses, reasons } = estimate(part);
            matches.push({
                start,
                end,
                guesses: (guesses * (end - start)) / size,
                reasons: ["repeat", ...reasons],
            });
        }
    }

    return matches;
}

/** Finds three characters or more with the same step of 1 to 5 between them. */
function findSequences(password: string): MatchType[] {
    const matches: MatchType[] = [];
    let start = 0;
    while (start < password.length - 2) {
        const readStep = (index: number): number =>
            password.charCodeAt(index) - password.charCodeAt(index - 1);
        const step = readStep(start + 1);
        let end = start + 2;
        while (end < password.length && readStep(end) === step) end += 1;

        const part = password.slice(start, end);
        const isOneKind = /^(?:[a-z]+|[A-Z]+|\p{N}+|\P{ASCII}+)$/u.test(part);
        if (step !== 0 && Math.abs(step) <= 5 && end - start > 2 && isOneKind) {
            let guesses = /^\p{N}/u.test(part) ? 10 : 26;
            if (/^[aAzZ019]/u.test(part)) guesses = 4;
            if (step < 0) guesses *= 2;
            matches.push({
                start,
                end,
                guesses: guesses * part.length,
                reasons: ["sequence"],
            });
        }

        start = end - 1;
    }

    return matches;
}

/** Finds years from 1900 through 2039 and dates with or without separators. */
function findDates(password: string): MatchType[] {
    const matches: MatchType[] = [];
    for (let start = 0; start < password.length; start += 1) {
        for (let end = start + 4; end <= start + 10; end += 1) {
            if (end > password.length) break;

            const part = password.slice(start, end);
            if (/^(?:19\d\d|20[0-3]\d)$/u.test(part)) {
                matches.push({
                    start,
                    end,
                    guesses: countYearGuesses(Number(part)),
                    reasons: ["year"],
                });
            }

            const separated =
                /^(\d{1,4})([\s/\\_.-])(\d{1,2})\2(\d{1,4})$/u.exec(part);
            const year =
                separated === null
                    ? readCompactDate(part)
                    : readDateYear([
                          separated[1] as string,
                          separated[3] as string,
                          separated[4] as string,
                      ]);
            if (year !== undefined) {
                matches.push({
                    start,
                    end,
                    guesses:
                        countYearGuesses(year) *
                        365 *
                        (separated === null ? 1 : 4),
                    reasons: ["date"],
                });
            }
        }
    }

    return matches;
}

/** The guesses for a year: its distance from now, and at least 20. */
function countYearGuesses(year: number): number {
    return Math.max(Math.abs(year - referenceYear), 20);
}

/** The year of 4 to 8 digits that can be cut into a date, the one nearest to now. */
function readCompactDate(part: string): number | undefined {
    if (!/^\d{4,8}$/u.test(part)) return undefined;

    let nearest: number | undefined;
    for (let first = 1; first <= 4; first += 1) {
        for (let second = first + 1; second <= first + 2; second += 1) {
            const year = readDateYear([
                part.slice(0, first),
                part.slice(first, second),
                part.slice(second),
            ]);
            if (year === undefined) continue;
            if (
                nearest === undefined ||
                countYearGuesses(year) < countYearGuesses(nearest)
            ) {
                nearest = year;
            }
        }
    }

    return nearest;
}

/** The year of three numbers that form a date with the year first or last. */
function readDateYear([first, second, third]: readonly [
    string,
    string,
    string,
]): number | undefined {
    for (const [yearText, dayOrMonth] of [
        [third, first],
        [first, third],
    ] as const) {
        const year = readYear(yearText);
        const smaller = Math.min(Number(dayOrMonth), Number(second));
        const larger = Math.max(Number(dayOrMonth), Number(second));
        const isDay = smaller >= 1 && smaller <= 12 && larger <= 31;
        if (year !== undefined && isDay && dayOrMonth.length <= 2) return year;
    }

    return undefined;
}

/** A year of 4 digits from 1900 through 2050, or of 2 digits. */
function readYear(text: string): number | undefined {
    const value = Number(text);
    if (text.length === 2) return value > 50 ? 1900 + value : 2000 + value;

    return text.length === 4 && value >= 1900 && value <= 2050
        ? value
        : undefined;
}
