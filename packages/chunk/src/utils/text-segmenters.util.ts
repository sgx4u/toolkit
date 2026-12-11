/** Segmenters for one chunk call. Created when the call runs, not at load. */
export type TextSegmentersType = {
    sentence: Intl.Segmenter;
    word: Intl.Segmenter;
    grapheme: Intl.Segmenter;
};

/** Builds the three segmenters for `locale`. `locale` must already be valid. */
export function createTextSegmenters(locale: string): TextSegmentersType {
    return {
        sentence: new Intl.Segmenter(locale, { granularity: "sentence" }),
        word: new Intl.Segmenter(locale, { granularity: "word" }),
        grapheme: new Intl.Segmenter(locale, { granularity: "grapheme" }),
    };
}
