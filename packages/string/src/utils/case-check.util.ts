/** Every setting of the two options that move a word boundary. */
const boundarySettings = [
    { keepConsecutiveUppercase: false, mergeAmbiguousCharacters: false },
    { keepConsecutiveUppercase: false, mergeAmbiguousCharacters: true },
    { keepConsecutiveUppercase: true, mergeAmbiguousCharacters: false },
    { keepConsecutiveUppercase: true, mergeAmbiguousCharacters: true },
] as const;

/**
 * Whether `convert` returns `text` unchanged with any setting of
 * `keepConsecutiveUppercase` and `mergeAmbiguousCharacters`. With a
 * `separator`, each word between separators must be non-empty and pass with a
 * setting of its own, so `md5_hash_2` can mix them. Digits have no case, so a
 * word also passes when it passes with its digits removed, as `K8S` and `B2B`
 * do.
 *
 * So `sha256`, `HTTP2_PORT`, and `userID` count as written in their case,
 * although the default conversion would place a boundary inside them.
 */
export function isConvertedForm({
    text,
    convert,
    separator,
}: {
    text: string;
    separator?: string;
    convert: (options: {
        text: string;
        keepConsecutiveUppercase: boolean;
        mergeAmbiguousCharacters: boolean;
    }) => string;
}): boolean {
    const words = separator === undefined ? [text] : text.split(separator);

    return words.every(
        (word) =>
            word.length > 0 &&
            [...new Set([word, removeDigits(word)])].some((form) =>
                boundarySettings.some(
                    (setting) => convert({ text: form, ...setting }) === form,
                ),
            ),
    );
}

/** `text` without its decimal digits. */
export function removeDigits(text: string): string {
    return text.replace(/\p{Nd}+/gu, "");
}
