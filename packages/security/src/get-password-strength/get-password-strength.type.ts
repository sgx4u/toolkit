/**
 * What made a password easier to guess. A password can have several.
 *
 * - `"empty"`: there is no text.
 * - `"truncated"`: only the first 100 characters were read, counted as
 *   `text.length` counts them.
 * - `"commonPassword"`: a part is on the common-password list.
 * - `"userInput"`: a part is one of the `userInputs`.
 * - `"letterSwap"`: a listed part has signs for letters, such as `p@ssw0rd`.
 * - `"reversed"`: a listed part is written backwards.
 * - `"keyboardWalk"`: a part follows neighbouring keys, such as `zxcvbn`.
 * - `"repeat"`: a part is repeated, such as `aaa` or `abcabc`.
 * - `"sequence"`: a part counts up or down, such as `abcd` or `9753`.
 * - `"date"` and `"year"`: a part reads as a date or a recent year.
 */
export type PasswordStrengthReasonType =
    | "empty"
    | "truncated"
    | "commonPassword"
    | "userInput"
    | "letterSwap"
    | "reversed"
    | "keyboardWalk"
    | "repeat"
    | "sequence"
    | "date"
    | "year";

/** The estimate `getPasswordStrength` returns. */
export type GetPasswordStrengthResultType = {
    /**
     * `0` below 1,005 guesses, `1` below 1,000,005, `2` below 100,000,005,
     * `3` below 10,000,000,005, and `4` from there. These are the limits of
     * zxcvbn: 10^3, 10^6, 10^8 and 10^10, each plus 5.
     */
    score: 0 | 1 | 2 | 3 | 4;
    /** The base-10 logarithm of the estimated number of guesses. */
    guessesLog10: number;
    /**
     * What made the password easier to guess, in the order it appears. The
     * list is empty when no pattern was found.
     */
    reasons: PasswordStrengthReasonType[];
};

export type GetPasswordStrengthArgumentsType = {
    /** The password. */
    text: string;
    /**
     * Texts an attacker would try first for this person, such as a name, an
     * email address or the name of the site. Each text and each word of it
     * counts as a common password when it has 3 characters or more, or 2 in
     * Chinese, Japanese, Korean, Thai, Lao, Khmer and Burmese writing.
     * Capitals are ignored. Only the first 1,000 characters of each are read.
     */
    userInputs?: readonly string[];
};
