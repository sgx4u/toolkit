import type { LocaleType } from "../types/locale.type.js";

export type IterateSentencesArgumentsType = {
    /** The text, in the pieces it arrives in. */
    chunks: AsyncIterable<string> | Iterable<string>;
    /**
     * A language tag such as `"de"` or `"en-GB"`, or a list of them. A
     * malformed tag is ignored.
     *
     * @defaultValue `"en"`
     */
    locale?: LocaleType;
};
