import { removeInvisibleCharacters } from "../utils/invisible-characters.util.js";
import { toFieldKey } from "../utils/search-field.util.js";
import type {
    ParseSearchQueryArgumentsType,
    SearchQueryTermType,
} from "./parse-search-query.type.js";

// `\s` holds U+FEFF, which is part of a word here, so it is named beside it.
const exclusionExpression = /-(?=[^\s-]|\uFEFF)/y;
const fieldExpression = /((?:[^\s:"\u201C-\u201F]|\uFEFF)+):(?=\S|\uFEFF)/y;
const phraseExpression =
    /["\u201C-\u201F]([^"\u201C-\u201F]*)["\u201C-\u201F]?/y;

/** White space, or an invisible character before a term. */
const betweenTermsExpression = /\s|[\u00AD\u200C\u2060\uFEFF]|\u200D/;

/** A word, with the quoted value of a name that is no field. */
const wordExpression =
    /(?:(?!:["\u201C-\u201F])(?:\S|\uFEFF))*(?::["\u201C-\u201F][^"\u201C-\u201F]*["\u201C-\u201F]?)?/y;

/**
 * Reads what people type in a search box, in order.
 *
 * Each term is `{ text, isPhrase, isExcluded, field? }`. `"exact phrase"`,
 * `-word`, `-"a phrase"`, `field:value`, `field:"two words"` and
 * `-field:value` are recognised. With `fields`, only those names are fields:
 * they are compared without case, and `field` is the name as the list has
 * it. Without it, a name of ASCII letters, digits, `_` and `-` directly
 * followed by `:` and a value is a field, except that `http://x` and `10:30`
 * stay words. A quote opens a phrase at the start of a term or of a field's
 * value, an unclosed one runs to the end, and curly double quotes, also
 * the low `„` of German, work as straight ones. A soft hyphen or another
 * invisible character inside a word does not end it and stays in the term's
 * `text`; a field name is read without them. An empty phrase, or one of only
 * white space, is left out. There are no boolean operators: `AND` and `OR`
 * are ordinary words. Empty text returns `[]`.
 * The call takes the bare text or one arguments object. Nothing throws and
 * no input is mutated.
 *
 * @example
 * parseSearchQuery('cat -dog "exact phrase"')
 * // [{ text: "cat", isPhrase: false, isExcluded: false }, { text: "dog", isPhrase: false, isExcluded: true }, { text: "exact phrase", isPhrase: true, isExcluded: false }]
 * parseSearchQuery({ text: "title:hello", fields: ["title"] })
 * // [{ text: "hello", isPhrase: false, isExcluded: false, field: "title" }]
 * parseSearchQuery("http://x 10:30")
 * // [{ text: "http://x", isPhrase: false, isExcluded: false }, { text: "10:30", isPhrase: false, isExcluded: false }]
 * @see {@link matchesSearchQuery} Applies the terms to an item.
 */
export function parseSearchQuery(
    input: string | ParseSearchQueryArgumentsType,
): SearchQueryTermType[] {
    const { text, fields }: ParseSearchQueryArgumentsType =
        typeof input === "string" ? { text: input } : input;
    const listed =
        fields &&
        new Map(fields.map((name) => [toFieldKey(name), name] as const));
    const terms: SearchQueryTermType[] = [];
    let index = 0;
    while (index < text.length) {
        if (betweenTermsExpression.test(text.charAt(index))) {
            index += 1;
            continue;
        }

        const exclusion = matchAt(exclusionExpression, text, index);
        index += exclusion?.[0].length ?? 0;
        const name = matchAt(fieldExpression, text, index);
        const valueIndex = index + (name?.[0].length ?? 0);
        const isUrl = text.startsWith("//", valueIndex);
        const field = name && readField(name[1]!, isUrl, listed);
        if (field !== undefined) index = valueIndex;

        const phrase = matchAt(phraseExpression, text, index);
        const term = phrase ?? matchAt(wordExpression, text, index)!;
        index += term[0].length;
        const value = phrase?.[1] ?? term[0];
        if (removeInvisibleCharacters(value).trim() === "") continue;
        terms.push({
            text: value,
            isPhrase: phrase !== undefined,
            isExcluded: exclusion !== undefined,
            ...(field !== undefined && { field }),
        });
    }

    return terms;
}

/** The match of a sticky `expression` at `index` of `text`. */
function matchAt(
    expression: RegExp,
    text: string,
    index: number,
): RegExpExecArray | undefined {
    expression.lastIndex = index;

    return expression.exec(text) ?? undefined;
}

/**
 * The field that `name` stands for, or `undefined` when it is part of a word:
 * a name the list does not have or, without a list, a scheme or a number.
 */
function readField(
    name: string,
    isUrl: boolean,
    listed: ReadonlyMap<string, string> | undefined,
): string | undefined {
    if (listed !== undefined) return listed.get(toFieldKey(name));
    const visible = removeInvisibleCharacters(name);
    const isField =
        !isUrl && /^[\w-]+$/.test(visible) && !/^\d+$/.test(visible);

    return isField ? visible : undefined;
}
