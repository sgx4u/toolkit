import { readTextArguments } from "../utils/arguments.util.js";
import { splitSlugRuns } from "../utils/slug.util.js";
import { readLocale, toLowerCaseIn } from "../utils/locale.util.js";
import { transliterateText } from "../utils/transliteration.util.js";
import type { SlugifyTransliteratedArgumentsType } from "./slugify-transliterated.type.js";

/**
 * Builds a slug from the transliteration of text.
 *
 * The call takes the text itself or one arguments object. The text is
 * lowercased, unless `lowerCase` is `false`, and then transliterated. An
 * apostrophe before a letter and after a letter or a digit is dropped, so
 * `don't` gives `dont` and `90's` gives `90s`. Each run of characters that are
 * not letters or digits becomes one `separator`. Separators are removed from
 * both ends. The default separator is `-` and the default is lowercase, so
 * `Hello, World!` becomes `hello-world`. Lowercase runs before transliteration,
 * because the Turkish lowercase of the `I` that `İ` is mapped to would be `ı`.
 * Without a locale, lowercase uses the locale-independent rules. A malformed
 * locale is ignored. Nothing throws and no input is mutated.
 * A run of more than 30 combining marks is cut to 30.
 *
 * @example
 * slugifyTransliterated("Привет мир") // "privet-mir"
 * slugifyTransliterated("Children’s books") // "childrens-books"
 * slugifyTransliterated({ text: "Über", locale: "de" }) // "ueber"
 * @see {@link transliterate} Maps text to Latin letters.
 * @see {@link slugify} Builds a slug and keeps letters of other scripts.
 */
export function slugifyTransliterated(
    input: string | SlugifyTransliteratedArgumentsType,
): string {
    const {
        text,
        locale,
        separator = "-",
        lowerCase = true,
    } = readTextArguments<SlugifyTransliteratedArgumentsType>(input);
    const tags = readLocale(locale);
    const cased = lowerCase ? toLowerCaseIn(text, tags) : text;

    return splitSlugRuns(transliterateText(cased, tags)).join(separator);
}
