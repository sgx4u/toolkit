/** Endings whose `e` is silent inside a longer word, as in `safely`. */
const silentInnerExpression =
    /[^aeiouy]e(?:ly|ness|ment|less|ful|ments|fully|man|men)$/;

/** Endings after which a possessive `'s` is a syllable, as in `boss's`. */
export const hissingEndExpression: RegExp =
    /(?:[sxz]|(?<!stoma|epo)ch|sh|ce|ge|se|xe|ze|(?:iche|ouche|anche|cache|stache|nache|uache))$/;

/** Neighboring vowels that are two syllables, as in `create` and `science`. */
const splitVowelsExpression =
    /ia(?!n$|l$|ns$|ls$|ge|r)|io(?!n|us)|[^ctgx]ious|iu|eo(?!us|n)|ua(?!r)|uo|ii|[^qg]ui(?=ty)|[aeiouy]ing(?!y)|[iy]er|[^gqs]uer|creat|ea(?=$|tor|tion)|[^aeiouycstgx]ia[nl]|(?:[^aeioulcstgxn]|[^aeioun]n|[^l]l)ion|uent|ien[ct]|eou(?!s)|ism$|isms$|thm$|yi/g;

/**
 * Estimates the syllables of one lower-case English word by its spelling.
 *
 * The estimate is right for 92 percent of the words of the CMU Pronouncing
 * Dictionary; `syllable-exceptions.data.ts` holds the others.
 *
 * @example
 * estimateSyllables("wanted") // 2
 */
export function estimateSyllables(word: string): number {
    const isPossessive =
        word.endsWith("'s") && hissingEndExpression.test(word.slice(0, -2));
    const possessive = isPossessive ? 1 : 0;
    const letters = word.replace(/'s?$/, "").replaceAll("'", "");
    if (letters.length <= 2) return 1 + possessive;

    let count = letters.match(/[aeiouy]+/g)?.length ?? 0;
    if (hasSilentEnding(letters)) count -= 1;
    if (silentInnerExpression.test(letters) && count > 1) count -= 1;
    if (letters.endsWith("ically")) count -= 1;
    count += letters.match(splitVowelsExpression)?.length ?? 0;

    return Math.max(1, count + possessive);
}

/** Whether the last vowel group of `letters` is written but not spoken. */
function hasSilentEnding(letters: string): boolean {
    if (/[^aeiouy]e$/.test(letters)) return !/[^aeiouyl]le$/.test(letters);
    if (letters.endsWith("es")) {
        return (
            /(?:[aeiouy]l|[^aeiouysxzcgl])es$/.test(letters) &&
            !/(?:ch|sh)es$/.test(letters)
        );
    }
    if (letters.endsWith("ed")) {
        return (
            /[^aeiouytd]ed$/.test(letters) &&
            !/[^aeiouylr][lr]ed$/.test(letters)
        );
    }

    return /[qg]ue$/.test(letters) && !letters.startsWith("ar");
}
