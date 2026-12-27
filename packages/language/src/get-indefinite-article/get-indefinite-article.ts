import { spokenAcronyms } from "../data/inflection.data.js";
import { foldText, normalizeText } from "../utils/folding.util.js";

const spokenAcronymSet = /* @__PURE__ */ new Set(spokenAcronyms);

/**
 * Words that start with a vowel letter and a "you" or "w" sound, including
 * lower-case initialisms such as `url`. A word in `uni` is read as `un` and a
 * word in `i` where its next letters say so, as in `unimportant`.
 */
const consonantSoundExpression =
    /^(?:eu|ewe|ubiq|ubiet|ufo|uig|uint(?!e)|uk|ugand|ulysses|unanim|unary|unesco|uni(?!de|dio|g(?!ram)|ll|m(?!od|ol)|n(?!om|uc)|ron|ssu|tem)|ur[aeiou]|url|us[aeu]|using|usb|usda|ut[eio]|utah|uu|uv[aeu]|(?:ui|us|uv)(?![a-z])|ouija|once|one(?![a-z])|oneself|oneness|onesie|onetime)/u;

/**
 * Words that start with a consonant letter and a vowel sound: a silent `h`, an
 * initialism such as `html` or `mRNA`, or `x` read as a letter in `Xbox`.
 * `Euler` starts with "oy", unlike the other words in `eu`.
 */
const vowelSoundExpression =
    /^(?:euler|heir|honest|honor|honour|hour|hors[ -]d|html|http|(?:mrna|msc|nth)(?![a-z])|x[^aeiouy])/u;

/**
 * Returns the English indefinite article for a word.
 *
 * The choice follows pronunciation. `honour` takes `an` because the `h` is
 * silent. `unicorn` takes `a` because it starts with a "you" sound. `8`
 * takes `an`. `FBI` takes `an` because the letter name starts with a vowel
 * sound. A common acronym that is said as a word follows the word, so
 * `NASA` takes `a`. Any other word in capitals is read letter by letter too,
 * because it cannot be told from an initialism: `SALE` takes `an`, as `S` is
 * said "ess". Give a shouted word in lower case. A word or acronym that the
 * lists do not know follows the regular rule: its first letter decides. An
 * empty text takes `a`. Nothing throws and the input is not mutated.
 *
 * @decision The rules are English only, so there is no `locale` option.
 * @example
 * getIndefiniteArticle("apple") // "an"
 * getIndefiniteArticle("honour") // "an"
 * getIndefiniteArticle("unicorn") // "a"
 * getIndefiniteArticle("FBI") // "an"
 * getIndefiniteArticle("NASA") // "a"
 * @see {@link pluralize} Returns the plural of a noun.
 * @see {@link singularize} Returns the singular of a noun.
 */
export function getIndefiniteArticle(text: string): string {
    const spoken = foldText(text).replace(/^[^\p{L}\p{N}]+/u, "");
    if (/^\d/u.test(spoken)) {
        return startsWithVowelNumber(spoken) ? "an" : "a";
    }

    const first = /^[\p{L}\p{N}]*/u.exec(spoken)![0];
    const isSpelledOut =
        (/^[A-Za-z]$/u.test(first) || /^[A-Z][A-Z\d]+$/u.test(first)) &&
        first !== "ONE" &&
        !spokenAcronymSet.has(first);
    if (isSpelledOut) return /^[AEFHILMNORSX]/iu.test(first) ? "an" : "a";

    const lower = normalizeText(spoken.toLowerCase(), "NFD");
    if (vowelSoundExpression.test(lower)) return "an";
    if (consonantSoundExpression.test(lower)) return "a";

    return /^[aeiou]/u.test(lower) ? "an" : "a";
}

/** Whether a number is read as "eight…", "eleven…" or "eighteen…". */
function startsWithVowelNumber(text: string): boolean {
    const whole = /^[\d,]*/u.exec(text)![0];
    if (whole.startsWith("8")) return true;
    if (!/^1,?[18]/u.test(whole)) return false;

    // `11,000` starts with "eleven". `1100` is read as "eleven hundred".
    const digitCount = whole.replaceAll(",", "").length;

    return digitCount % 3 === 2 || (digitCount === 4 && !whole.includes(","));
}
