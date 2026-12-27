import type { QuoteStyleType } from "../types/quote-style.type.js";

/** The quote character of each style. */
export const quoteCharacters: Readonly<Record<QuoteStyleType, string>> = {
    double: '"',
    single: "'",
    backtick: "`",
};
