import type { QuoteStyleType } from "../types/quote-style.type.js";

export type UnquoteStringArgumentsType = {
    /** The text to unwrap. */
    text: string;
    /**
     * Which quote to remove. When omitted, the first and last characters
     * must be the same `"`, `'`, or backtick.
     *
     * @defaultValue Any matching pair of `"`, `'`, or a backtick.
     */
    style?: QuoteStyleType;
};
