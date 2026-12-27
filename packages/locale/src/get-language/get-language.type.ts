import type { LanguageCodeType } from "../data/codes.type.js";

/** One language of ISO 639-1. */
export type LanguageType = {
    /** Two-letter code. */
    readonly code: LanguageCodeType;
    /** Three-letter ISO 639-2 code for terminology, such as `deu`. */
    readonly alpha3: string;
    /** Three-letter code libraries use when it differs, such as `ger`. */
    readonly bibliographicCode?: string;
    /** English name. */
    readonly name: string;
    /** Name in the language itself. */
    readonly nativeName: string;
    /** Direction the language is usually written in. */
    readonly direction: "ltr" | "rtl";
};
