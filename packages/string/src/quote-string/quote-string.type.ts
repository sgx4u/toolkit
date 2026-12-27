import type { QuoteStyleType } from "../types/quote-style.type.js";

export type QuoteStringArgumentsType = {
    /** The text to wrap. */
    text: string;
    /**
     * Which quote to wrap `text` in.
     *
     * @defaultValue `"double"`
     */
    style?: QuoteStyleType;
};
