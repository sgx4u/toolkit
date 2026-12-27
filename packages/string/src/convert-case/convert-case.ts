import { convertProgrammingCase } from "../utils/case-convert.util.js";
import {
    toLowerCaseIn,
    toUpperCaseIn,
    readLocale,
} from "../utils/locale.util.js";
import { toCapitalCase } from "../to-capital-case/to-capital-case.js";
import { toNoCase } from "../to-no-case/to-no-case.js";
import { toSentenceCase } from "../to-sentence-case/to-sentence-case.js";
import { toTitleCase } from "../to-title-case/to-title-case.js";
import type { ConvertCaseArgumentsType } from "./convert-case.type.js";

/**
 * Converts the text to the named case.
 *
 * The call takes one arguments object with `text` and `case`. Programming
 * cases use `keepConsecutiveUppercase` and `mergeAmbiguousCharacters`.
 * Title case uses `style` and `smallWords`, and title and capital case use
 * `keepCapitals`. `"lower"` and `"upper"` map the whole string without
 * splitting words. An empty string stays empty. Nothing throws and no input is
 * mutated.
 *
 * @example
 * convertCase({ text: "foo bar", case: "camel" }) // "fooBar"
 * convertCase({ text: "foo bar", case: "snake" }) // "foo_bar"
 * convertCase({ text: "foo bar", case: "title" }) // "Foo Bar"
 * convertCase({ text: "I", case: "lower", locale: "tr" }) // "ı"
 * @see {@link toCamelCase} Converts to camel case.
 * @see {@link toPascalCase} Converts to pascal case.
 * @see {@link toSnakeCase} Converts to snake case.
 * @see {@link toKebabCase} Converts to kebab case.
 * @see {@link toConstantCase} Converts to constant case.
 * @see {@link toDotCase} Converts to dot case.
 * @see {@link toPathCase} Converts to path case.
 * @see {@link toTrainCase} Converts to train case.
 * @see {@link toPascalSnakeCase} Converts to pascal snake case.
 * @see {@link toTitleCase} Converts to title case.
 * @see {@link toSentenceCase} Converts to sentence case.
 * @see {@link toCapitalCase} Converts to capital case.
 * @see {@link toNoCase} Converts to space-separated lower case.
 * @see {@link splitWords} Splits the text into the words this function joins.
 */
export function convertCase(input: ConvertCaseArgumentsType): string {
    const { text, case: caseName, locale } = input;
    switch (caseName) {
        case "title":
            return toTitleCase(input);
        case "sentence":
            return toSentenceCase(input);
        case "capital":
            return toCapitalCase(input);
        case "no-case":
            return toNoCase(input);
        case "lower":
            return toLowerCaseIn(text, readLocale(locale));
        case "camel":
        case "pascal":
        case "snake":
        case "kebab":
        case "constant":
        case "dot":
        case "path":
        case "train":
        case "pascal-snake":
            return convertProgrammingCase(input, caseName);
        default:
            return toUpperCaseIn(text, readLocale(locale));
    }
}
