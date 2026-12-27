import type { LocaleType } from "@sgx4u/string";

/** A bare string is checked against the built-in English list. */
export type FindProfanityArgumentsType = {
    /** The text to check. */
    text: string;
    /**
     * Language of the text. The built-in list is English only, so another
     * language is checked against `extraWords` alone. A tag `Intl` refuses
     * means English.
     *
     * @defaultValue `"en"`
     */
    locale?: LocaleType;
    /**
     * More words to find. Each entry is a word of letters and digits, or
     * several joined by spaces, hyphens or apostrophes, such as
     * `son of a gun`, `v-bucks` or `y'all`. Those are found where the words
     * follow each other: spaces and hyphens match any run of spaces, line
     * breaks, hyphens and underscores, and an apostrophe matches `'` and `’`.
     * An entry with other punctuation, such as the full stop of `f.u`, or with
     * `!`, `*`, `|` or `+` at its edge, as in `C++` or `yahoo!`, is never
     * found. Case, Latin accents and spaces around an entry are ignored, but
     * one capital letter before digits in the text is read as a code, so `k2`
     * finds `k2` and not `K2`.
     *
     * @defaultValue `[]`
     */
    extraWords?: readonly string[];
    /**
     * Words to let through, such as a listed word that is fine in your app.
     * An entry covers that word only, so `"ass"` does not cover `"asses"`.
     * An entry of several words covers an `extraWords` entry of the same
     * words.
     *
     * @defaultValue `[]`
     */
    allowedWords?: readonly string[];
};

/** One offensive word in a text. */
export type ProfanityMatchType = {
    /**
     * The word that was found: your `extraWords` entry in lower case, without
     * the spaces around it, or else the word of the built-in list.
     */
    word: string;
    /** Index in the text where the word starts. */
    start: number;
    /**
     * Index just past the word, so `text.slice(start, end)` is the word as
     * written.
     */
    end: number;
};
