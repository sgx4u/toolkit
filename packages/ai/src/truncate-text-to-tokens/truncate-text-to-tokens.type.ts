import type { CountTokensType } from "../types/chunk.type.js";

/** What `truncateTextToTokens` left out. */
export type TextTruncationOmittedType = {
    /** About how many tokens were left out: the text's token count minus the kept part's. */
    tokens: number;
};

/** Which end of a text `truncateTextToTokens` keeps. */
export type TruncateTextKeepType = "start" | "end" | "both";

/** The arguments of `truncateTextToTokens`. */
export type TruncateTextToTokensArgumentsType = {
    /** The text to shorten. */
    text: string;
    /**
     * The most tokens the result may hold, the marker included. A positive
     * integer.
     */
    maxTokens: number;
    /**
     * Counts the tokens of a text. Pass the tokenizer of your model for exact
     * sizes.
     *
     * @defaultValue `estimateTokenCount`
     */
    countTokens?: CountTokensType;
    /**
     * A language tag such as `"en"` or `"ja"`, used to find sentences, words
     * and characters.
     *
     * @defaultValue "en"
     */
    locale?: string;
    /**
     * Builds the note added after a shortened text. Return `""` to add
     * nothing.
     *
     * @defaultValue A note such as `[truncated: ~120 tokens omitted]`
     */
    marker?: (omitted: TextTruncationOmittedType) => string;
    /**
     * Which part of the text to keep: the start, the end, or a start and an
     * end of about equal token size with the marker between them.
     *
     * @defaultValue "start"
     */
    keep?: TruncateTextKeepType;
};

/** The result of `truncateTextToTokens`. */
export type TruncateTextToTokensResultType = {
    /**
     * The kept part of the text, with the marker when part of the text was
     * left out. With `keep: "start"` the marker follows the kept start; with
     * `"end"` it comes first; with `"both"` it sits between the kept start
     * and the kept end.
     */
    text: string;
    /** `false` when `text` is the input unchanged. */
    truncated: boolean;
    /** `countTokens(text)` of the result. Never more than `maxTokens`. */
    tokenCount: number;
};
