import type { CurrencyCodeType } from "../data/codes.type.js";

/** One currency of ISO 4217. */
export type CurrencyType = {
    /** Three-letter code. */
    readonly code: CurrencyCodeType;
    /** Numeric code, three digits. */
    readonly numeric: string;
    /** Digits after the decimal point. Metals and units of account have none. */
    readonly minorDigits?: number;
    /** English name. */
    readonly name: string;
};
