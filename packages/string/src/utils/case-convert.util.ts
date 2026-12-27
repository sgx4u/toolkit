import type { LocaleType } from "../types/locale.type.js";
import { readTextArguments } from "./arguments.util.js";
import { joinCaseWords } from "./case-join.util.js";
import { readLocale } from "./locale.util.js";
import { splitIntoWords } from "./words.util.js";

/** Shared arguments of the programming case converters. */
export type ProgrammingCaseArgumentsType = {
    /** The text to convert. */
    text: string;
    /**
     * A language tag such as `"tr"` or `"en-GB"`, or a list of them. A
     * malformed tag is ignored and the locale-independent rules apply.
     */
    locale?: LocaleType;
    /**
     * When `true`, an acronym such as `ID` stays uppercase in camel, pascal,
     * train, and pascal-snake.
     *
     * @defaultValue false
     */
    keepConsecutiveUppercase?: boolean;
    /**
     * When `true`, a number and the letters next to it stay in one word,
     * also across spaces and punctuation, so `plan b 2 go` is `plan` and
     * `b2go`. Two numbers that a space or punctuation parts stay apart,
     * and a capital after a number still starts a word.
     *
     * @defaultValue false
     */
    mergeAmbiguousCharacters?: boolean;
};

/**
 * Converts text to a programming case by splitting words and joining them.
 *
 * Apostrophes inside a word are dropped. The input is not changed.
 */
export function convertProgrammingCase(
    input: string | ProgrammingCaseArgumentsType,
    caseName:
        | "camel"
        | "pascal"
        | "snake"
        | "kebab"
        | "constant"
        | "dot"
        | "path"
        | "train"
        | "pascal-snake",
): string {
    const {
        text,
        locale,
        keepConsecutiveUppercase = false,
        mergeAmbiguousCharacters = false,
    } = readTextArguments<ProgrammingCaseArgumentsType>(input);
    const words = splitIntoWords(text, { mergeAmbiguousCharacters });

    return joinCaseWords({
        words,
        caseName,
        locale: readLocale(locale),
        keepConsecutiveUppercase,
    });
}
