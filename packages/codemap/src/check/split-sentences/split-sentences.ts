/** The abbreviations whose full stop never ends a sentence. */
const ABBREVIATION_PATTERN = /(?:^|[\s("'])(?:e\.g|i\.e|vs)\.$/iu;

/** Splits text into its sentences. */
export function splitSentences(text: string): string[] {
    const sentences: string[] = [];
    let start = 0;
    for (const match of text.matchAll(
        /[.!?](?<closing>["'”’)\]]*)\s+(?=["'“‘(]*\p{Lu})/gu,
    )) {
        const end = match.index + 1;
        if (ABBREVIATION_PATTERN.test(text.slice(start, end))) {
            continue;
        }

        const closing = match.groups?.closing ?? "";
        sentences.push(text.slice(start, end + closing.length).trim());
        start = match.index + match[0].length;
    }

    const last = text.slice(start).trim();

    return last === "" ? sentences : [...sentences, last];
}
